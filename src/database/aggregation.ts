import type { Collection, Document, Filter } from 'mongodb';
import type { OrderDocument } from './documents/order.document.js';

/** Joins the vendor onto each menu item. */
export const vendorLookup: Document[] = [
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
            businessName: 1,
            image: 1,
            isBlocked: 1,
            subscriptionPlan: 1,
            subscriptionExpiresAt: 1,
          },
        },
      ],
    },
  },
  { $unwind: '$vendor' },
  {
    $addFields: {
      'vendor.isPremium': {
        $and: [
          { $eq: ['$vendor.subscriptionPlan', 'premium'] },
          { $gt: ['$vendor.subscriptionExpiresAt', '$$NOW'] },
        ],
      },
    },
  },
  {
    $project: {
      'vendor.subscriptionPlan': 0,
      'vendor.subscriptionExpiresAt': 0,
    },
  },
];

/** Approved items from vendors who are not blocked: the only items the public can see. */
export const publicItemStages: Document[] = [
  { $match: { status: 'approved' } },
  ...vendorLookup,
  { $match: { 'vendor.isBlocked': { $ne: true } } },
];

/** Orders joined with the item, the customer and the vendor. */
export const orderLookups = (match: Filter<OrderDocument>): Document[] => [
  { $match: match },
  { $sort: { createdAt: -1 } },
  {
    $lookup: {
      from: 'menuItems',
      localField: 'itemId',
      foreignField: '_id',
      as: 'item',
      pipeline: [
        { $project: { itemName: 1, images: 1, price: 1, category: 1 } },
      ],
    },
  },
  { $unwind: '$item' },
  {
    $lookup: {
      from: 'user',
      localField: 'customerId',
      foreignField: '_id',
      as: 'customer',
      pipeline: [{ $project: { name: 1, email: 1, image: 1 } }],
    },
  },
  { $unwind: '$customer' },
  {
    $lookup: {
      from: 'user',
      localField: 'vendorId',
      foreignField: '_id',
      as: 'vendor',
      pipeline: [{ $project: { name: 1, businessName: 1, image: 1 } }],
    },
  },
  { $unwind: '$vendor' },
];

/** Returns `{ pending: 2, approved: 5 }` style counts. */
export const countBy = async <T extends Document>(
  collection: Collection<T>,
  field: string,
  match: Filter<T> = {},
): Promise<Record<string, number>> => {
  const rows = await collection
    .aggregate<{ _id: string; count: number }>([
      { $match: match },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    ])
    .toArray();

  return Object.fromEntries(rows.map((row) => [row._id, row.count]));
};
