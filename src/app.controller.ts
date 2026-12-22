import { Controller, Get } from '@nestjs/common';
import { ApiException } from './common/exceptions/api.exception.js';
import { MongoService } from './database/mongodb.service.js';

@Controller()
export class AppController {
  constructor(private readonly mongo: MongoService) {}

  @Get()
  root() {
    return { name: 'PizzaHub API', status: 'ok' };
  }

  @Get('api/health')
  async health() {
    try {
      await this.mongo.ping();
      return { status: 'ok' };
    } catch {
      throw new ApiException(503, 'Database unavailable');
    }
  }
}
