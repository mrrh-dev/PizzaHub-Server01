import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Stripe from 'stripe';
import { FREE_ITEM_LIMIT } from '../../../common/constants.js';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { isPremium } from '../../../common/utils/helpers.js';
import { parseObjectId } from '../../../common/utils/validation.js';
import type { AppConfig } from '../../../config/configuration.js';
import type { TransactionDocument } from '../../../database/documents/transaction.document.js';
import type { UserDocument } from '../../../database/documents/user.document.js';
import { TransactionsRepository } from '../../../database/repositories/transactions.repository.js';
import { UsersRepository } from '../../../database/repositories/users.repository.js';
import { StripeService } from '../../stripe/stripe.service.js';
import { VendorPlanService } from '../vendor-plan.service.js';
import type { ConfirmSubscriptionDto } from './dto/confirm-subscription.dto.js';

export interface SubscriptionView {
  plan: 'free' | 'premium';
  expiresAt: Date | null | undefined;
  cancelling: boolean;
  activeItems: number;
  itemLimit: number | null;
  transactions: TransactionDocument[];
}

@Injectable()
export class VendorSubscriptionService {
  private readonly authUrl: string;

  constructor(
    private readonly stripe: StripeService,
    private readonly users: UsersRepository,
    private readonly transactions: TransactionsRepository,
    private readonly plan: VendorPlanService,
    config: ConfigService<AppConfig, true>,
  ) {
    this.authUrl = config.get('betterAuthUrl', { infer: true });
  }

  getSubscription(user: UserDocument): Promise<SubscriptionView> {
    return this.buildView(user);
  }

  /**
   * Fallback for when the success redirect lands before the webhook (or the
   * webhook is not forwarded locally). Still verified server-side: the
   * Checkout Session is fetched from Stripe and must be paid and owned by
   * this vendor.
   */
  async confirm(
    user: UserDocument,
    body: ConfirmSubscriptionDto | undefined,
  ): Promise<SubscriptionView> {
    const sessionId = body?.sessionId;
    if (typeof sessionId !== 'string' || !sessionId.startsWith('cs_')) {
      throw new ApiException(400, 'sessionId is required');
    }

    let session: Stripe.Checkout.Session;
    try {
      session = await this.stripe.client.checkout.sessions.retrieve(sessionId, {
        expand: ['subscription'],
      });
    } catch {
      throw new ApiException(404, 'Checkout session not found');
    }

    const vendorId = String(user._id);
    const owner = session.metadata?.vendorId ?? session.client_reference_id;
    if (owner !== vendorId) {
      throw new ApiException(
        403,
        'This checkout session does not belong to your account',
      );
    }

    if (
      session.mode === 'subscription' &&
      session.payment_status === 'paid' &&
      session.subscription
    ) {
      const sub =
        typeof session.subscription === 'string'
          ? await this.stripe.client.subscriptions.retrieve(
              session.subscription,
            )
          : session.subscription;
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

    const fresh = await this.users.findById(user._id);
    if (!fresh) {
      throw new Error('Account not found after checkout confirmation');
    }
    return this.buildView(fresh);
  }

  /** The vendor id comes from the verified token, so nobody can start a session for another vendor. */
  async checkout(user: UserDocument): Promise<{ url: string | null }> {
    if (isPremium(user)) {
      throw new ApiException(409, 'You already have an active Premium plan');
    }

    const vendorId = String(user._id);
    const session = await this.stripe.client.checkout.sessions.create({
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: vendorId,
      metadata: { vendorId },
      subscription_data: { metadata: { vendorId } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: 900,
            recurring: { interval: 'month' },
            product_data: {
              name: 'PizzaHub Premium',
              description:
                'Unlimited menu items, Premium badge and featured placement',
            },
          },
        },
      ],
      success_url: `${this.authUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${this.authUrl}/payment/cancel`,
    });

    return { url: session.url };
  }

  /** Premium stays until the paid period ends. Stripe then sends customer.subscription.deleted. */
  async cancel(
    user: UserDocument,
  ): Promise<{ cancelling: boolean; expiresAt: Date | null | undefined }> {
    if (!isPremium(user)) {
      throw new ApiException(409, 'You do not have an active Premium plan');
    }

    const last = await this.transactions.findLatestPaid(user._id);
    if (!last) {
      throw new ApiException(404, 'No subscription found');
    }

    await this.stripe.client.subscriptions.update(last.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });
    await this.users.updateById(user._id, { subscriptionCancelling: true });
    return { cancelling: true, expiresAt: user.subscriptionExpiresAt };
  }

  async resume(user: UserDocument): Promise<{ cancelling: boolean }> {
    if (!isPremium(user) || !user.subscriptionCancelling) {
      throw new ApiException(
        409,
        'Your subscription is not scheduled to cancel',
      );
    }

    const last = await this.transactions.findLatestPaid(user._id);
    if (!last) {
      throw new ApiException(404, 'No subscription found');
    }

    await this.stripe.client.subscriptions.update(last.stripeSubscriptionId, {
      cancel_at_period_end: false,
    });
    await this.users.updateById(user._id, { subscriptionCancelling: false });
    return { cancelling: false };
  }

  private async buildView(user: UserDocument): Promise<SubscriptionView> {
    const premium = isPremium(user);
    return {
      plan: premium ? 'premium' : 'free',
      expiresAt: premium ? user.subscriptionExpiresAt : null,
      cancelling: premium && !!user.subscriptionCancelling,
      activeItems: await this.plan.activeItemCount(user._id),
      itemLimit: premium ? null : FREE_ITEM_LIMIT,
      transactions: await this.transactions.findLatestForVendor(user._id),
    };
  }
}
