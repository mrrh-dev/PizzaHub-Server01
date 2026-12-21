import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import type { ConfirmSubscriptionDto } from './dto/confirm-subscription.dto.js';
import { VendorSubscriptionService } from './vendor-subscription.service.js';

@Controller('api/vendor/subscription')
@UseGuards(AuthGuard, RolesGuard)
@Roles('vendor')
export class VendorSubscriptionController {
  constructor(private readonly subscription: VendorSubscriptionService) {}

  @Get()
  getSubscription(@CurrentUser() user: UserDocument) {
    return this.subscription.getSubscription(user);
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  confirm(
    @CurrentUser() user: UserDocument,
    @Body() body: ConfirmSubscriptionDto | undefined,
  ) {
    return this.subscription.confirm(user, body);
  }

  @Post('checkout')
  @HttpCode(HttpStatus.OK)
  checkout(@CurrentUser() user: UserDocument) {
    return this.subscription.checkout(user);
  }

  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@CurrentUser() user: UserDocument) {
    return this.subscription.cancel(user);
  }

  @Post('resume')
  @HttpCode(HttpStatus.OK)
  resume(@CurrentUser() user: UserDocument) {
    return this.subscription.resume(user);
  }
}
