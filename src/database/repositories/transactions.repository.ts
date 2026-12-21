import { Injectable } from '@nestjs/common';
import type { Collection, ObjectId } from 'mongodb';
import type { TransactionDocument } from '../documents/transaction.document.js';
import type { TransactionWithVendor } from '../documents/joined.document.js';
import { MongoService } from '../mongodb.service.js';

export interface NewTransaction {
  vendorId: ObjectId;
  amount: number;
  currency: string | null;
  stripeSessionId?: string;
  stripeSubscriptionId: string;
  stripeInvoiceId: string;
  status: 'paid' | 'failed';
}

@Injectable()
export class TransactionsRepository {
  private readonly collection: Collection<TransactionDocument>;

  constructor(mongo: MongoService) {
    this.collection = mongo.transactions;
  }

  findLatestForVendor(
    vendorId: ObjectId,
    limit = 10,
  ): Promise<TransactionDocument[]> {
    return this.collection
      .find({ vendorId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }

  findLatestPaid(vendorId: ObjectId) {
    return this.collection.findOne(
      { vendorId, status: 'paid' },
      { sort: { createdAt: -1 } },
    );
  }

  /**
   * Stripe may send the same event twice, so the unique stripeInvoiceId
   * makes this safe to repeat.
   */
  save(transaction: NewTransaction) {
    return this.collection.updateOne(
      { stripeInvoiceId: transaction.stripeInvoiceId },
      {
        $setOnInsert: {
          plan: 'premium' as const,
          createdAt: new Date(),
          ...transaction,
        },
      },
      { upsert: true },
    );
  }

  countAll(): Promise<number> {
    return this.collection.countDocuments();
  }

  sumPaid(): Promise<{ total: number }[]> {
    return this.collection
      .aggregate<{ total: number }>([
        { $match: { status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ])
      .toArray();
  }

  findForAdmin(): Promise<TransactionWithVendor[]> {
    return this.collection
      .aggregate<TransactionWithVendor>([
        { $sort: { createdAt: -1 } },
        { $limit: 200 },
        {
          $lookup: {
            from: 'user',
            localField: 'vendorId',
            foreignField: '_id',
            as: 'vendor',
            pipeline: [
              {
                $project: {
                  name: 1,
                  email: 1,
                  businessName: 1,
                  image: 1,
                },
              },
            ],
          },
        },
        {
          $unwind: {
            path: '$vendor',
            preserveNullAndEmptyArrays: true,
          },
        },
      ])
      .toArray();
  }
}
