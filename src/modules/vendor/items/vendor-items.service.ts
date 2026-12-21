import { Injectable } from '@nestjs/common';
import type { ItemStatus } from '../../../common/constants.js';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { parseObjectId } from '../../../common/utils/validation.js';
import type { MenuItemDocument } from '../../../database/documents/menu-item.document.js';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { MenuItemsRepository } from '../../../database/repositories/menu-items.repository.js';
import { OrdersRepository } from '../../../database/repositories/orders.repository.js';
import { VendorPlanService } from '../vendor-plan.service.js';
import type { SetAvailabilityDto } from './dto/set-availability.dto.js';
import type { VendorItemDto } from './dto/vendor-item.dto.js';
import { cleanItem } from './item-input.js';

@Injectable()
export class VendorItemsService {
  constructor(
    private readonly menuItems: MenuItemsRepository,
    private readonly orders: OrdersRepository,
    private readonly plan: VendorPlanService,
  ) {}

  list(user: UserDocument): Promise<MenuItemDocument[]> {
    return this.menuItems.findByVendor(user._id);
  }

  async create(user: UserDocument, body: VendorItemDto | undefined) {
    const data = cleanItem(body);
    await this.plan.assertCanActivate(user);

    const item = {
      ...data,
      vendorId: user._id,
      status: 'pending' as const,
      createdAt: new Date(),
    };
    const result = await this.menuItems.insert(item);
    return { _id: result.insertedId, ...item };
  }

  /** Edited items go back to review, unless the vendor has paused them. */
  async update(
    user: UserDocument,
    id: string,
    body: VendorItemDto | undefined,
  ) {
    const item = await this.getOwned(user, id);
    const data = cleanItem(body);
    const status: ItemStatus =
      item.status === 'inactive' ? 'inactive' : 'pending';
    if (item.status === 'rejected') {
      await this.plan.assertCanActivate(user, item._id);
    }

    await this.menuItems.updateById(item._id, { ...data, status });
    return { ...item, ...data, status };
  }

  /** Vendors can pause an approved item or resume a paused one. */
  async setAvailability(
    user: UserDocument,
    id: string,
    body: SetAvailabilityDto | undefined,
  ) {
    const { available } = body ?? {};
    if (typeof available !== 'boolean') {
      throw new ApiException(400, 'available: must be true or false');
    }

    const item = await this.getOwned(user, id);
    if (item.status !== (available ? 'inactive' : 'approved')) {
      throw new ApiException(
        409,
        available
          ? 'Only paused items can be made available again'
          : 'Only approved items can be paused',
      );
    }
    if (available) {
      await this.plan.assertCanActivate(user, item._id);
    }

    const status: ItemStatus = available ? 'approved' : 'inactive';
    await this.menuItems.updateById(item._id, { status });
    return { ...item, status };
  }

  async remove(user: UserDocument, id: string) {
    const item = await this.getOwned(user, id);
    const activeOrders = await this.orders.countActiveForItem(item._id);
    if (activeOrders) {
      throw new ApiException(
        409,
        'This item has active orders. Resolve them before deleting it.',
      );
    }

    await this.menuItems.deleteById(item._id);
    return { deleted: true };
  }

  /** Loads an item only if the signed-in vendor owns it. */
  private async getOwned(
    user: UserDocument,
    id: string,
  ): Promise<MenuItemDocument> {
    const item = await this.menuItems.findOwned(parseObjectId(id), user._id);
    if (!item) {
      throw new ApiException(404, 'Menu item not found');
    }
    return item;
  }
}
