import { Injectable } from '@nestjs/common';
import { TransactionsRepository } from '../../../database/repositories/transactions.repository.js';
import { MenuItemsRepository } from '../../../database/repositories/menu-items.repository.js';
import { UsersRepository } from '../../../database/repositories/users.repository.js';

export interface AdminOverview {
  totalUsers: number;
  totalVendors: number;
  totalCustomers: number;
  totalMenuItems: number;
  pendingMenuItems: number;
  totalTransactions: number;
  revenue: number;
  itemsByStatus: Record<string, number>;
}

@Injectable()
export class AdminOverviewService {
  constructor(
    private readonly users: UsersRepository,
    private readonly menuItems: MenuItemsRepository,
    private readonly transactions: TransactionsRepository,
  ) {}

  async getOverview(): Promise<AdminOverview> {
    const [
      totalUsers,
      totalVendors,
      totalCustomers,
      totalMenuItems,
      pendingMenuItems,
      totalTransactions,
      revenueRows,
      itemsByStatus,
    ] = await Promise.all([
      this.users.countAll(),
      this.users.countByRole('vendor'),
      this.users.countByRole('customer'),
      this.menuItems.countAll(),
      this.menuItems.countByStatus('pending'),
      this.transactions.countAll(),
      this.transactions.sumPaid(),
      this.menuItems.countByStatusGrouped(),
    ]);

    return {
      totalUsers,
      totalVendors,
      totalCustomers,
      totalMenuItems,
      pendingMenuItems,
      totalTransactions,
      revenue: revenueRows[0]?.total ?? 0,
      itemsByStatus,
    };
  }
}
