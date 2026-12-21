export interface AppConfig {
  port: number;
  mongodbUri: string;
  mongodbDb: string;
  betterAuthUrl: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
}

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export default (): AppConfig => ({
  port: process.env.PORT ? Number(process.env.PORT) : 5000,
  mongodbUri: required('MONGODB_URI'),
  mongodbDb: process.env.MONGODB_DB || 'pizzahub01',
  betterAuthUrl: (
    process.env.BETTER_AUTH_URL ?? 'http://localhost:3001'
  ).replace(/\/$/, ''),
  stripeSecretKey: required('STRIPE_SECRET_KEY'),
  stripeWebhookSecret: required('STRIPE_WEBHOOK_SECRET'),
});
