import { Controller, Get } from '@nestjs/common';
import { MenuService } from './menu.service.js';

@Controller('api/stats')
export class StatsController {
  constructor(private readonly menu: MenuService) {}

  @Get()
  getStats() {
    return this.menu.getStats();
  }
}
