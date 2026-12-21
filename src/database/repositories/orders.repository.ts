import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import type { Collection, Filter } from 'mongodb';
import { countBy, orderLookups } from '../aggregation.js';
import type { OrderDocument } from '../documents/order.document.js';
import type { OrderWithRelations } from '../documents/joined.document.js';
import { MongoService } from '../mongodb.service.js';

@Injectable()
export class OrdersRepository {
  private readonly collection: Collection<OrderDocument>;

  constructor(mongo: MongoService) {
    this.collection = mongo.orders;
  }

  insert(order: Omit<OrderDocument, '_id'>) {
    return this.collection.insertOne({ ...order, _id: new ObjectId() });
  }

  findOne(filter: Filter<OrderDocument>) {
    return this.collection.findOne(filter);
  }

  findForCustomer(customerId: ObjectId): Promise<OrderWithRelations[]> {
    return this.collection
      .aggregate<OrderWithRelations>(orderLookups({ customerId }))
      .toArray();
  }

  findForVendor(vendorId: ObjectId): Promise<OrderWithRelations[]> {
    return this.collection
      .aggregate<OrderWithRelations>(orderLookups({ vendorId }))
      .toArray();
  }

  cancelPending(id: ObjectId, customerId: ObjectId) {
    return this.collection.findOneAndUpdate(
      { _id: id, customerId, status: 'pending' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' },
    );
  }

  updateStatusIfPending(
    id: ObjectId,
    vendorId: ObjectId,
    status: 'accepted' | 'rejected',
  ) {
    return this.collection.findOneAndUpdate(
      { _id: id, vendorId, status: 'pending' },
      { $set: { status } },
      { returnDocument: 'after' },
    );
  }

  countActiveForItem(itemId: ObjectId): Promise<number> {
    return this.collection.countDocuments({
      itemId,
      status: { $in: ['pending', 'accepted'] },
    });
  }

  cancelPendingForItem(itemId: ObjectId) {
    return this.collection.updateMany(
      { itemId, status: 'pending' },
      { $set: { status: 'cancelled' } },
    );
  }

  countByStatus(
    match: Filter<OrderDocument> = {},
  ): Promise<Record<string, number>> {
    return countBy(this.collection, 'status', match);
  }

  countForVendor(vendorId: ObjectId): Promise<number> {
    return this.collection.countDocuments({ vendorId });
  }

  countForCustomer(customerId: ObjectId): Promise<number> {
    return this.collection.countDocuments({ customerId });
  }
}
