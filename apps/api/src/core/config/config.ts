import { z } from 'zod';

const MIN_SECRET_LENGTH = 16;
const MAX_RECONCILE_INTERVAL_SECONDS = 60 * 60;
const MAX_RECONCILE_PENDING_AFTER_SECONDS = 24 * 60 * 60;
export const DEFAULT_RECONCILE_INTERVAL_SECONDS = 60;
export const DEFAULT_RECONCILE_PENDING_AFTER_SECONDS = 15 * 60;

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  HOST: z.string().min(1).default('::'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().min(1),
  INTERNAL_API_TOKEN: z.string().min(MIN_SECRET_LENGTH),
  MOCKPAY_API_URL: z.url({ protocol: /^https?$/ }),
  MOCKPAY_API_KEY: z.string().min(1),
  MOCKPAY_WEBHOOK_SECRET: z.string().min(1),
  WEBHOOK_NOTIFICATION_URL: z.url({ protocol: /^https?$/ }),
  TIP_WEB_PUBLIC_URL: z.url({ protocol: /^https?$/ }),
  RECONCILE_INTERVAL_SECONDS: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_RECONCILE_INTERVAL_SECONDS)
    .default(DEFAULT_RECONCILE_INTERVAL_SECONDS),
  RECONCILE_PENDING_AFTER_SECONDS: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_RECONCILE_PENDING_AFTER_SECONDS)
    .default(DEFAULT_RECONCILE_PENDING_AFTER_SECONDS),
  SEED_ADMIN_EMAIL: z.string().min(3).default('admin@example.com'),
  SEED_ADMIN_PASSWORD: z.string().min(1),
});

export interface AppConfig {
  readonly port: number;
  readonly host: string;
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly logLevel: string;
  readonly databaseUrl: string;
  readonly internalApiToken: string;
  readonly mockPayApiUrl: string;
  readonly mockPayApiKey: string;
  readonly mockPayWebhookSecret: string;
  readonly webhookNotificationUrl: string;
  readonly tipWebPublicUrl: string;
  readonly reconcileIntervalSeconds: number;
  readonly reconcilePendingAfterSeconds: number;
  readonly seedAdminEmail: string;
  readonly seedAdminPassword: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid configuration: ${z.prettifyError(parsed.error)}`);
  }
  const data = parsed.data;
  return {
    port: data.PORT,
    host: data.HOST,
    nodeEnv: data.NODE_ENV,
    logLevel: data.LOG_LEVEL,
    databaseUrl: data.DATABASE_URL,
    internalApiToken: data.INTERNAL_API_TOKEN,
    mockPayApiUrl: data.MOCKPAY_API_URL,
    mockPayApiKey: data.MOCKPAY_API_KEY,
    mockPayWebhookSecret: data.MOCKPAY_WEBHOOK_SECRET,
    webhookNotificationUrl: data.WEBHOOK_NOTIFICATION_URL,
    tipWebPublicUrl: data.TIP_WEB_PUBLIC_URL,
    reconcileIntervalSeconds: data.RECONCILE_INTERVAL_SECONDS,
    reconcilePendingAfterSeconds: data.RECONCILE_PENDING_AFTER_SECONDS,
    seedAdminEmail: data.SEED_ADMIN_EMAIL,
    seedAdminPassword: data.SEED_ADMIN_PASSWORD,
  };
}
