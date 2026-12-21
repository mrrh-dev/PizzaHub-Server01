import { Controller, Get, UseGuards } from '@nestjs/common';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { VendorOverviewService } from './vendor-overview.service.js';

@Controller('api/vendor')
@UseGuards(AuthGuard, RolesGuard)
@Roles('vendor')
export class VendorOverviewController {
  constructor(private readonly overview: VendorOverviewService) {}

  @Get('overview')
  getOverview(@CurrentUser() user: UserDocument) {
    return this.overview.getOverview(user);
  }
}
