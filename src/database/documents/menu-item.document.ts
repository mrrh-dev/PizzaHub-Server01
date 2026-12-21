import type { ObjectId } from 'mongodb';
import type { ItemStatus, MenuCategory } from '../../common/constants.js';

/** `menuItems` collection document. */
export interface MenuItemDocument {
  _id: ObjectId;
  itemName: string;
  category: MenuCategory;
  description: string;
  price: number;
  location: string;
  images: string[];
  vendorId: ObjectId;
  status: ItemStatus;
  createdAt: Date;
}
