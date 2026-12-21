import { Controller, Get, UseGuards } from '@nestjs/common';
import type { UserDocument } from '../../database/documents/user.document.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { OrdersService } from './orders.service.js';

@Controller('api/customer')
@UseGuards(AuthGuard, RolesGuard)
@Roles('customer')
export class CustomerOverviewController {
  constructor(private readonly orders: OrdersService) {}

  @Get('overview')
  getOverview(@CurrentUser() user: UserDocument) {
    return this.orders.getCustomerOverview(user);
  }
}
