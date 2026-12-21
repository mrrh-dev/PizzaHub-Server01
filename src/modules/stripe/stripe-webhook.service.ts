import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { parseObjectId } from '../../common/utils/validation.js';
import type { AppConfig } from '../../config/configuration.js';
import { TransactionsRepository } from '../../database/repositories/transactions.repository.js';
import { StripeService } from './stripe.service.js';

type InvoiceWithParent = Stripe.Invoice & {
  parent?: {
    subscription_details?: {
      subscription?: string | Stripe.Subscription;
    };
  };
};

/**
 * Premium is switched on, renewed or switched off ONLY here, after Stripe's
 * signature has been verified.
 */
@Injectable()
export class StripeWebhookService {
  private readonly webhookSecret: string;

  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly stripe: StripeService,
    private readonly transactions: TransactionsRepository,
  ) {
    this.webhookSecret = config.get('stripeWebhookSecret', { infer: true });
  }

  async handle(
    payload: Buffer | undefined,
    signature: string | undefined,
  ): Promise<void> {
    let event: Stripe.Event;
    try {
      event = this.stripe.client.webhooks.constructEvent(
        payload ?? Buffer.from(''),
        signature ?? '',
        this.webhookSecret,
      );
    } catch {
      throw new ApiException(400, 'Invalid webhook signature');
    }

    const object = event.data.object;

    // First payment
    if (event.type === 'checkout.session.completed') {
      const session = object as Stripe.Checkout.Session;
      const vendorId = session.metadata?.vendorId;
      if (
        session.mode === 'subscription' &&
        session.payment_status === 'paid' &&
        vendorId
      ) {
        const sub = await this.stripe.client.subscriptions.retrieve(
          session.subscription as string,
        );
        await this.stripe.setPremium(vendorId, sub);
        await this.stripe.saveTransaction({
          vendorId: parseObjectId(vendorId),
          amount: (session.amount_total ?? 0) / 100,
          currency: session.currency,
          stripeSessionId: session.id,
          stripeSubscriptionId: sub.id,
          stripeInvoiceId:
            typeof session.invoice === 'string'
              ? session.invoice
              : `session_${session.id}`,
          status: 'paid',
        });
      }
    }

    // Renewals (the first invoice is handled above) and failed payments
    if (
      event.type === 'invoice.paid' ||
      event.type === 'invoice.payment_failed'
    ) {
      const invoice = object as InvoiceWithParent;
      const subId = invoice.parent?.subscription_details?.subscription;
      const paid = event.type === 'invoice.paid';
      if (subId && !(paid && invoice.billing_reason !== 'subscription_cycle')) {
        const sub = await this.stripe.client.subscriptions.retrieve(
          typeof subId === 'string' ? subId : subId.id,
        );
        if (sub.metadata.vendorId) {
          if (paid) {
            await this.stripe.setPremium(sub.metadata.vendorId, sub);
          }
          await this.stripe.saveTransaction({
            vendorId: parseObjectId(sub.metadata.vendorId),
            amount: (paid ? invoice.amount_paid : invoice.amount_due) / 100,
            currency: invoice.currency,
            stripeSubscriptionId: sub.id,
            stripeInvoiceId: invoice.id,
            status: paid ? 'paid' : 'failed',
          });
        }
      }
    }

    // Cancelled from the Stripe side, or the flag for "ends at period end" changed
    if (event.type === 'customer.subscription.updated') {
      const subscription = object as Stripe.Subscription;
      if (subscription.metadata.vendorId) {
        const sub = await this.stripe.client.subscriptions.retrieve(
          subscription.id,
        );
        if (['active', 'trialing'].includes(sub.status)) {
          await this.stripe.setPremium(sub.metadata.vendorId, sub);
        } else if (
          ['canceled', 'unpaid', 'incomplete_expired'].includes(sub.status)
        ) {
          await this.stripe.setFree(sub.metadata.vendorId);
        }
      }
    }

    // The paid period is over
    if (event.type === 'customer.subscription.deleted') {
      const subscription = object as Stripe.Subscription;
      if (subscription.metadata.vendorId) {
        const latest = await this.transactions.findLatestPaid(
          parseObjectId(subscription.metadata.vendorId),
        );
        if (!latest || latest.stripeSubscriptionId === subscription.id) {
          await this.stripe.setFree(subscription.metadata.vendorId);
        }
      }
    }
  }
}
