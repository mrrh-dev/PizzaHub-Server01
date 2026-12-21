import { Injectable } from '@nestjs/common';
import type { ObjectId } from 'mongodb';
import { FREE_ITEM_LIMIT } from '../../common/constants.js';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { isPremium } from '../../common/utils/helpers.js';
import type { UserDocument } from '../../database/documents/user.document.js';
import { MenuItemsRepository } from '../../database/repositories/menu-items.repository.js';

/**
 * Free vendors can have 3 active (pending or approved) items.
 * Premium vendors have unlimited items.
 */
@Injectable()
export class VendorPlanService {
  constructor(private readonly menuItems: MenuItemsRepository) {}

  activeItemCount(vendorId: ObjectId, excludeId?: ObjectId): Promise<number> {
    return this.menuItems.countActive(vendorId, excludeId);
  }

  async assertCanActivate(
    user: UserDocument,
    excludeId?: ObjectId,
  ): Promise<void> {
    if (isPremium(user)) return;
    if ((await this.activeItemCount(user._id, excludeId)) >= FREE_ITEM_LIMIT) {
      throw new ApiException(
        403,
        `The Free plan allows up to ${FREE_ITEM_LIMIT} active items. Upgrade to Premium to add more.`,
        'PLAN_LIMIT',
      );
    }
  }
}
