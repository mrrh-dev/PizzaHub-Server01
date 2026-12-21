import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return { name: 'PizzaHub API', status: 'ok' };
  }

  @Get('api/health')
  health() {
    return { status: 'ok' };
  }
}
