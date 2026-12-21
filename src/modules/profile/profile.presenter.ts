import type { ObjectId } from 'mongodb';
import type { UserRole } from '../../common/constants.js';
import { isPremium } from '../../common/utils/helpers.js';
import type { UserDocument } from '../../database/documents/user.document.js';

export interface ProfileView {
  id: ObjectId;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  businessName: string | null;
  subscriptionPlan: 'free' | 'premium';
  subscriptionExpiresAt: Date | null;
  createdAt: Date;
}

export interface AdminUserView extends ProfileView {
  isBlocked: boolean;
}

export const profileView = (user: UserDocument): ProfileView => {
  const premium = isPremium(user);
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    role: user.role,
    businessName: user.businessName ?? null,
    subscriptionPlan: premium ? 'premium' : 'free',
    subscriptionExpiresAt: premium
      ? (user.subscriptionExpiresAt ?? null)
      : null,
    createdAt: user.createdAt,
  };
};

export const userView = (user: UserDocument): AdminUserView => ({
  ...profileView(user),
  isBlocked: !!user.isBlocked,
});
