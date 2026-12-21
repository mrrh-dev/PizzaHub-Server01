import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import type { Collection, DeleteResult, Filter, Sort } from 'mongodb';
import { PIZZA_CATEGORIES } from '../../common/constants.js';
import type { ItemStatus } from '../../common/constants.js';
import { countBy, publicItemStages, vendorLookup } from '../aggregation.js';
import type { MenuItemDocument } from '../documents/menu-item.document.js';
import type { MenuItemWithVendor } from '../documents/joined.document.js';
import { MongoService } from '../mongodb.service.js';

export interface PublicMenuQuery {
  match: Filter<MenuItemWithVendor>;
  sort: Sort;
  skip: number;
  limit: number;
}

interface PublicMenuFacet {
  data: MenuItemWithVendor[];
  total: { n: number }[];
}

@Injectable()
export class MenuItemsRepository {
  private readonly collection: Collection<MenuItemDocument>;

  constructor(mongo: MongoService) {
    this.collection = mongo.menuItems;
  }

  async findPublicMenu(
    query: PublicMenuQuery,
  ): Promise<{ items: MenuItemWithVendor[]; total: number }> {
    const [result] = await this.collection
      .aggregate<PublicMenuFacet>([
        ...publicItemStages,
        { $match: query.match },
        {
          $facet: {
            data: [
              { $sort: query.sort },
              { $skip: query.skip },
              { $limit: query.limit },
            ],
            total: [{ $count: 'n' }],
          },
        },
      ])
      .toArray();

    return {
      items: result?.data ?? [],
      total: result?.total[0]?.n ?? 0,
    };
  }

  findFeatured(): Promise<MenuItemWithVendor[]> {
    return this.collection
      .aggregate<MenuItemWithVendor>([
        ...publicItemStages,
        { $match: { category: { $in: PIZZA_CATEGORIES } } },
        { $sort: { 'vendor.isPremium': -1, createdAt: -1 } },
        { $limit: 6 },
      ])
      .toArray();
  }

  async findLocations(): Promise<string[]> {
    const rows = await this.collection
      .aggregate<{ _id: string }>([
        ...publicItemStages,
        { $group: { _id: '$location' } },
        { $sort: { _id: 1 } },
      ])
      .toArray();

    return rows.map((row) => row._id);
  }

  async getPublicStats(): Promise<{ items: number; restaurants: number }> {
    const [row] = await this.collection
      .aggregate<{ items: number; restaurants: number }>([
        ...publicItemStages,
        {
          $group: {
            _id: null,
            items: { $sum: 1 },
            vendors: { $addToSet: '$vendorId' },
          },
        },
        {
          $project: {
            _id: 0,
            items: 1,
            restaurants: { $size: '$vendors' },
          },
        },
      ])
      .toArray();

    return {
      items: row?.items ?? 0,
      restaurants: row?.restaurants ?? 0,
    };
  }

  async findByIdWithVendor(id: ObjectId): Promise<MenuItemWithVendor | null> {
    const [item] = await this.collection
      .aggregate<MenuItemWithVendor>([{ $match: { _id: id } }, ...vendorLookup])
      .toArray();

    return item ?? null;
  }

  findOwned(id: ObjectId, vendorId: ObjectId) {
    return this.collection.findOne({ _id: id, vendorId });
  }

  findByVendor(vendorId: ObjectId) {
    return this.collection.find({ vendorId }).sort({ createdAt: -1 }).toArray();
  }

  insert(item: Omit<MenuItemDocument, '_id'>) {
    return this.collection.insertOne({ ...item, _id: new ObjectId() });
  }

  updateById(id: ObjectId, update: Partial<MenuItemDocument>) {
    return this.collection.updateOne({ _id: id }, { $set: update });
  }

  deleteById(id: ObjectId): Promise<DeleteResult> {
    return this.collection.deleteOne({ _id: id });
  }

  countActive(vendorId: ObjectId, excludeId?: ObjectId): Promise<number> {
    return this.collection.countDocuments({
      vendorId,
      status: { $in: ['pending', 'approved'] },
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });
  }

  countByVendor(vendorId: ObjectId): Promise<number> {
    return this.collection.countDocuments({ vendorId });
  }

  countAll(): Promise<number> {
    return this.collection.countDocuments();
  }

  countByStatus(status: ItemStatus): Promise<number> {
    return this.collection.countDocuments({ status });
  }

  countByStatusGrouped(
    match: Filter<MenuItemDocument> = {},
  ): Promise<Record<string, number>> {
    return countBy(this.collection, 'status', match);
  }

  findForAdmin(match: Filter<MenuItemWithVendor>) {
    return this.collection
      .aggregate<MenuItemWithVendor>([
        ...vendorLookup,
        { $match: match },
        { $sort: { createdAt: -1 } },
        { $limit: 200 },
      ])
      .toArray();
  }

  updateStatus(id: ObjectId, status: ItemStatus) {
    return this.collection.findOneAndUpdate(
      { _id: id },
      { $set: { status } },
      { returnDocument: 'after' },
    );
  }
}
