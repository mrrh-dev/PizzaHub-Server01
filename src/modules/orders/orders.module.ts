import { Module } from '@nestjs/common';
import { CustomerOverviewController } from './customer-overview.controller.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  controllers: [OrdersController, CustomerOverviewController],
  providers: [OrdersService],
})
export class OrdersModule {}
