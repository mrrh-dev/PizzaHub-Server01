import { Module } from '@nestjs/common';
import { AdminMenuItemsController } from './menu-items/admin-menu-items.controller.js';
import { AdminMenuItemsService } from './menu-items/admin-menu-items.service.js';
import { AdminOverviewController } from './overview/admin-overview.controller.js';
import { AdminOverviewService } from './overview/admin-overview.service.js';
import { AdminTransactionsController } from './transactions/admin-transactions.controller.js';
import { AdminTransactionsService } from './transactions/admin-transactions.service.js';
import { AdminUsersController } from './users/admin-users.controller.js';
import { AdminUsersService } from './users/admin-users.service.js';

@Module({
  controllers: [
    AdminOverviewController,
    AdminUsersController,
    AdminMenuItemsController,
    AdminTransactionsController,
  ],
  providers: [
    AdminOverviewService,
    AdminUsersService,
    AdminMenuItemsService,
    AdminTransactionsService,
  ],
})
export class AdminModule {}
