import type { ObjectId } from 'mongodb';
import type { OrderStatus } from '../../common/constants.js';

/** `orders` collection document. */
export interface OrderDocument {
  _id: ObjectId;
  itemId: ObjectId;
  vendorId: ObjectId;
  customerId: ObjectId;
  deliveryDate: string;
  deliveryAddress: string;
  message: string;
  status: OrderStatus;
  createdAt: Date;
}
