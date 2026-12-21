import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import type { SetAvailabilityDto } from './dto/set-availability.dto.js';
import type { VendorItemDto } from './dto/vendor-item.dto.js';
import { VendorItemsService } from './vendor-items.service.js';

@Controller('api/vendor/items')
@UseGuards(AuthGuard, RolesGuard)
@Roles('vendor')
export class VendorItemsController {
  constructor(private readonly items: VendorItemsService) {}

  @Get()
  list(@CurrentUser() user: UserDocument) {
    return this.items.list(user);
  }

  @Post()
  create(
    @CurrentUser() user: UserDocument,
    @Body() body: VendorItemDto | undefined,
  ) {
    return this.items.create(user, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() body: VendorItemDto | undefined,
  ) {
    return this.items.update(user, id, body);
  }

  @Patch(':id/availability')
  setAvailability(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() body: SetAvailabilityDto | undefined,
  ) {
    return this.items.setAvailability(user, id, body);
  }

  @Delete(':id')
  remove(@CurrentUser() user: UserDocument, @Param('id') id: string) {
    return this.items.remove(user, id);
  }
}
