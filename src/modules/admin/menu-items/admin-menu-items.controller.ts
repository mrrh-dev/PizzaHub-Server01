import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { AdminMenuItemsService } from './admin-menu-items.service.js';
import type { AdminMenuItemsQueryDto } from './dto/admin-menu-items-query.dto.js';
import type { UpdateItemStatusDto } from './dto/update-item-status.dto.js';

@Controller('api/admin/menu-items')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin')
export class AdminMenuItemsController {
  constructor(private readonly menuItems: AdminMenuItemsService) {}

  @Get()
  list(@Query() query: AdminMenuItemsQueryDto) {
    return this.menuItems.list(query);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateItemStatusDto | undefined,
  ) {
    return this.menuItems.updateStatus(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.menuItems.remove(id);
  }
}
