import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import type { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { VendorOrdersService } from './vendor-orders.service.js';

@Controller('api/vendor/orders')
@UseGuards(AuthGuard, RolesGuard)
@Roles('vendor')
export class VendorOrdersController {
  constructor(private readonly orders: VendorOrdersService) {}

  @Get()
  getOrders(@CurrentUser() user: UserDocument) {
    return this.orders.getOrders(user);
  }

  @Patch(':id')
  updateStatus(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() body: UpdateOrderStatusDto | undefined,
  ) {
    return this.orders.updateStatus(user, id, body);
  }
}
