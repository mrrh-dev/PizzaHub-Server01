import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { AdminUsersService } from './admin-users.service.js';
import type { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import type { BlockUserDto } from './dto/block-user.dto.js';

@Controller('api/admin/users')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  list(@Query() query: AdminUsersQueryDto) {
    return this.users.list(query);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.users.detail(id);
  }

  @Patch(':id/block')
  setBlocked(@Param('id') id: string, @Body() body: BlockUserDto | undefined) {
    return this.users.setBlocked(id, body);
  }
}
