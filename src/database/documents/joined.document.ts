import type { ObjectId } from 'mongodb';
import type { MenuCategory } from '../../common/constants.js';
import type { MenuItemDocument } from './menu-item.document.js';
import type { OrderDocument } from './order.document.js';
import type { TransactionDocument } from './transaction.document.js';

export interface VendorSummary {
  _id: ObjectId;
  name: string;
  businessName?: string | null;
  image?: string | null;
  isBlocked?: boolean;
  isPremium: boolean;
}

/** Menu item joined with its vendor (`vendorLookup` pipeline). */
export interface MenuItemWithVendor extends MenuItemDocument {
  vendor: VendorSummary;
}

export interface OrderItemSummary {
  _id: ObjectId;
  itemName: string;
  images: string[];
  price: number;
  category: MenuCategory;
}

export interface OrderCustomerSummary {
  _id: ObjectId;
  name: string;
  email: string;
  image?: string | null;
}

export interface OrderVendorSummary {
  _id: ObjectId;
  name: string;
  businessName?: string | null;
  image?: string | null;
}

/** Order joined with its item, customer and vendor (`orderLookups` pipeline). */
export interface OrderWithRelations extends OrderDocument {
  item: OrderItemSummary;
  customer: OrderCustomerSummary;
  vendor: OrderVendorSummary;
}

export interface TransactionVendorSummary {
  _id: ObjectId;
  name: string;
  email: string;
  businessName?: string | null;
  image?: string | null;
}

export interface TransactionWithVendor extends TransactionDocument {
  vendor?: TransactionVendorSummary;
}
