import { Module } from '@nestjs/common';
import { MenuController } from './menu.controller.js';
import { MenuService } from './menu.service.js';
import { StatsController } from './stats.controller.js';

@Module({
  controllers: [MenuController, StatsController],
  providers: [MenuService],
})
export class MenuModule {}
