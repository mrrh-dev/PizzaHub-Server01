import { Injectable } from '@nestjs/common';
import { isPremium } from '../../../common/utils/helpers.js';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { MenuItemsRepository } from '../../../database/repositories/menu-items.repository.js';
import { OrdersRepository } from '../../../database/repositories/orders.repository.js';
import { VendorPlanService } from '../vendor-plan.service.js';

export interface VendorOverview {
  totalItems: number;
  activeItems: number;
  pendingOrders: number;
  acceptedOrders: number;
  plan: 'free' | 'premium';
  itemsByStatus: Record<string, number>;
  ordersByStatus: Record<string, number>;
}

@Injectable()
export class VendorOverviewService {
  constructor(
    private readonly menuItems: MenuItemsRepository,
    private readonly orders: OrdersRepository,
    private readonly plan: VendorPlanService,
  ) {}

  async getOverview(user: UserDocument): Promise<VendorOverview> {
    const vendorId = user._id;
    const [totalItems, activeItems, itemsByStatus, ordersByStatus] =
      await Promise.all([
        this.menuItems.countByVendor(vendorId),
        this.plan.activeItemCount(vendorId),
        this.menuItems.countByStatusGrouped({ vendorId }),
        this.orders.countByStatus({ vendorId }),
      ]);

    return {
      totalItems,
      activeItems,
      pendingOrders: ordersByStatus.pending ?? 0,
      acceptedOrders: ordersByStatus.accepted ?? 0,
      plan: isPremium(user) ? 'premium' : 'free',
      itemsByStatus,
      ordersByStatus,
    };
  }
}
