import { Global, Module } from '@nestjs/common';
import { MongoService } from './mongodb.service.js';
import { MenuItemsRepository } from './repositories/menu-items.repository.js';
import { OrdersRepository } from './repositories/orders.repository.js';
import { TransactionsRepository } from './repositories/transactions.repository.js';
import { UsersRepository } from './repositories/users.repository.js';

@Global()
@Module({
  providers: [
    MongoService,
    UsersRepository,
    MenuItemsRepository,
    OrdersRepository,
    TransactionsRepository,
  ],
  exports: [
    MongoService,
    UsersRepository,
    MenuItemsRepository,
    OrdersRepository,
    TransactionsRepository,
  ],
})
export class DatabaseModule {}
