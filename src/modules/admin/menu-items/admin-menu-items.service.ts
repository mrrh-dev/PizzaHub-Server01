import { Injectable } from '@nestjs/common';
import type { Filter } from 'mongodb';
import { isItemStatus, type ItemStatus } from '../../../common/constants.js';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { escapeRegex, queryString } from '../../../common/utils/helpers.js';
import { parseObjectId } from '../../../common/utils/validation.js';
import type { MenuItemWithVendor } from '../../../database/documents/joined.document.js';
import { MenuItemsRepository } from '../../../database/repositories/menu-items.repository.js';
import { OrdersRepository } from '../../../database/repositories/orders.repository.js';
import type { AdminMenuItemsQueryDto } from './dto/admin-menu-items-query.dto.js';
import type { UpdateItemStatusDto } from './dto/update-item-status.dto.js';

@Injectable()
export class AdminMenuItemsService {
  constructor(
    private readonly menuItems: MenuItemsRepository,
    private readonly orders: OrdersRepository,
  ) {}

  list(query: AdminMenuItemsQueryDto): Promise<MenuItemWithVendor[]> {
    const { status } = query;
    if (status && !isItemStatus(status)) {
      throw new ApiException(400, 'status: unknown status');
    }
    const statusFilter: ItemStatus | undefined = isItemStatus(status)
      ? status
      : undefined;
    const search = queryString(query.q).trim().slice(0, 80);

    const match: Filter<MenuItemWithVendor> = {};
    if (statusFilter) match.status = statusFilter;
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      match.$or = [
        { itemName: rx },
        { category: rx },
        { location: rx },
        { 'vendor.name': rx },
        { 'vendor.businessName': rx },
      ];
    }

    return this.menuItems.findForAdmin(match);
  }

  async updateStatus(id: string, body: UpdateItemStatusDto | undefined) {
    const { status } = body ?? {};
    if (!isItemStatus(status)) {
      throw new ApiException(400, 'status: unknown status');
    }

    const result = await this.menuItems.updateStatus(parseObjectId(id), status);
    if (!result) {
      throw new ApiException(404, 'Menu item not found');
    }
    return result;
  }

  async remove(id: string): Promise<{ deleted: true }> {
    const itemId = parseObjectId(id);
    const { deletedCount } = await this.menuItems.deleteById(itemId);
    if (!deletedCount) {
      throw new ApiException(404, 'Menu item not found');
    }

    await this.orders.cancelPendingForItem(itemId);
    return { deleted: true };
  }
}
