import type { ObjectId } from 'mongodb';

/** `transactions` collection document. */
export interface TransactionDocument {
  _id: ObjectId;
  vendorId: ObjectId;
  amount: number;
  currency?: string | null;
  plan: 'premium';
  stripeSessionId?: string;
  stripeSubscriptionId: string;
  stripeInvoiceId: string;
  status: 'paid' | 'failed';
  createdAt: Date;
}
