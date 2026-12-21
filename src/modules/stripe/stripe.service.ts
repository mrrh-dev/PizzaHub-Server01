import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { parseObjectId } from '../../common/utils/validation.js';
import type { AppConfig } from '../../config/configuration.js';
import {
  TransactionsRepository,
  type NewTransaction,
} from '../../database/repositories/transactions.repository.js';
import { UsersRepository } from '../../database/repositories/users.repository.js';

const periodEnd = (subscription: Stripe.Subscription): Date =>
  new Date(subscription.items.data[0].current_period_end * 1000);

@Injectable()
export class StripeService {
  readonly client: Stripe;

  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly users: UsersRepository,
    private readonly transactions: TransactionsRepository,
  ) {
    this.client = new Stripe(config.get('stripeSecretKey', { infer: true }));
  }

  async setPremium(
    vendorId: string,
    subscription: Stripe.Subscription,
  ): Promise<void> {
    await this.users.updateVendorById(parseObjectId(vendorId), {
      subscriptionPlan: 'premium',
      subscriptionExpiresAt: periodEnd(subscription),
      subscriptionCancelling: subscription.cancel_at_period_end,
    });
  }

  async setFree(vendorId: string): Promise<void> {
    await this.users.updateById(parseObjectId(vendorId), {
      subscriptionPlan: 'free',
      subscriptionExpiresAt: null,
      subscriptionCancelling: false,
    });
  }

  saveTransaction(transaction: NewTransaction) {
    return this.transactions.save(transaction);
  }
}
