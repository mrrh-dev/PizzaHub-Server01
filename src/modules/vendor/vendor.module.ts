import { Module } from '@nestjs/common';
import { StripeModule } from '../stripe/stripe.module.js';
import { VendorItemsController } from './items/vendor-items.controller.js';
import { VendorItemsService } from './items/vendor-items.service.js';
import { VendorOrdersController } from './orders/vendor-orders.controller.js';
import { VendorOrdersService } from './orders/vendor-orders.service.js';
import { VendorOverviewController } from './overview/vendor-overview.controller.js';
import { VendorOverviewService } from './overview/vendor-overview.service.js';
import { VendorSubscriptionController } from './subscription/vendor-subscription.controller.js';
import { VendorSubscriptionService } from './subscription/vendor-subscription.service.js';
import { VendorPlanService } from './vendor-plan.service.js';

@Module({
  imports: [StripeModule],
  controllers: [
    VendorOverviewController,
    VendorItemsController,
    VendorOrdersController,
    VendorSubscriptionController,
  ],
  providers: [
    VendorPlanService,
    VendorOverviewService,
    VendorItemsService,
    VendorOrdersService,
    VendorSubscriptionService,
  ],
})
export class VendorModule {}
