import { Controller, Get, UseGuards } from '@nestjs/common';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../../auth/guards/auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { AdminTransactionsService } from './admin-transactions.service.js';

@Controller('api/admin/transactions')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin')
export class AdminTransactionsController {
  constructor(private readonly transactions: AdminTransactionsService) {}

  @Get()
  list() {
    return this.transactions.list();
  }
}
