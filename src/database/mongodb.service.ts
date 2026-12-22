import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Collection, Db, MongoClient } from 'mongodb';
import type { AppConfig } from '../config/configuration.js';
import type { MenuItemDocument } from './documents/menu-item.document.js';
import type { OrderDocument } from './documents/order.document.js';
import type { TransactionDocument } from './documents/transaction.document.js';
import type { UserDocument } from './documents/user.document.js';

@Injectable()
export class MongoService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MongoService.name);
  private readonly client: MongoClient;
  private readonly db: Db;

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    this.client = new MongoClient(
      this.config.get('mongodbUri', { infer: true }),
      {
        serverSelectionTimeoutMS: 10_000,
        connectTimeoutMS: 10_000,
      },
    );
    this.db = this.client.db(this.config.get('mongodbDb', { infer: true }));
  }

  async onModuleInit(): Promise<void> {
    await this.client.connect();
    this.logger.log('You successfully connected to MongoDB!');
    await this.ensureIndexes();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.close();
  }

  async ping(): Promise<void> {
    await this.db.command({ ping: 1 });
  }

  get users(): Collection<UserDocument> {
    return this.db.collection<UserDocument>('user');
  }

  get menuItems(): Collection<MenuItemDocument> {
    return this.db.collection<MenuItemDocument>('menuItems');
  }

  get orders(): Collection<OrderDocument> {
    return this.db.collection<OrderDocument>('orders');
  }

  get transactions(): Collection<TransactionDocument> {
    return this.db.collection<TransactionDocument>('transactions');
  }

  private async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.menuItems.createIndex({ status: 1, createdAt: -1 }),
      this.menuItems.createIndex({ vendorId: 1 }),
      this.orders.createIndex({ customerId: 1, createdAt: -1 }),
      this.orders.createIndex({ vendorId: 1, createdAt: -1 }),
      this.transactions.createIndex({ stripeInvoiceId: 1 }, { unique: true }),
    ]);
  }
}
