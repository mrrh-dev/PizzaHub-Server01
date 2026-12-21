import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import type { UserDocument } from '../../database/documents/user.document.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import type { MenuQueryDto } from './dto/menu-query.dto.js';
import { MenuService } from './menu.service.js';

@Controller('api/menu')
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get()
  getMenu(@Query() query: MenuQueryDto) {
    return this.menu.getMenu(query);
  }

  // Static routes must stay above `:id`.
  @Get('featured')
  getFeatured() {
    return this.menu.getFeatured();
  }

  @Get('locations')
  getLocations() {
    return this.menu.getLocations();
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  getById(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.menu.getById(id, user);
  }
}
