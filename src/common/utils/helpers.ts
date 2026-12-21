export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const sum = (counts: Record<string, number>): number =>
  Object.values(counts).reduce((total, count) => total + count, 0);

interface SubscriptionState {
  subscriptionPlan?: string | null;
  subscriptionExpiresAt?: Date | null;
}

export const isPremium = (
  user: SubscriptionState | null | undefined,
): boolean =>
  user?.subscriptionPlan === 'premium' &&
  !!user.subscriptionExpiresAt &&
  user.subscriptionExpiresAt > new Date();

/** Matches `parseInt(queryValue)` semantics used by the Express handlers. */
export const parseIntValue = (value: unknown): number =>
  parseInt(String(value ?? ''));

/** Matches `parseFloat(queryValue)` semantics used by the Express handlers. */
export const parseFloatValue = (value: unknown): number =>
  parseFloat(String(value ?? ''));

/** Reads an optional query string exactly like `String(query.x ?? '')`. */
export const queryString = (value: unknown): string => String(value ?? '');
