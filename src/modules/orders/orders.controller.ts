import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { UserDocument } from '../../database/documents/user.document.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import { OrdersService } from './orders.service.js';

@Controller('api/orders')
@UseGuards(AuthGuard, RolesGuard)
@Roles('customer')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @CurrentUser() user: UserDocument,
    @Body() body: CreateOrderDto | undefined,
  ) {
    return this.orders.create(user, body);
  }

  @Get('mine')
  getMine(@CurrentUser() user: UserDocument) {
    return this.orders.getMine(user);
  }

  @Patch(':id/cancel')
  cancel(@CurrentUser() user: UserDocument, @Param('id') id: string) {
    return this.orders.cancel(user, id);
  }
}
