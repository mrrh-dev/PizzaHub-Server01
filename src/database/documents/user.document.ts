import type { ObjectId } from 'mongodb';
import type { UserRole } from '../../common/constants.js';

/** Better Auth `user` collection document. */
export interface UserDocument {
  _id: ObjectId;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  businessName?: string | null;
  isBlocked?: boolean;
  subscriptionPlan?: 'free' | 'premium' | null;
  subscriptionExpiresAt?: Date | null;
  subscriptionCancelling?: boolean;
  createdAt: Date;
  updatedAt?: Date;
}
