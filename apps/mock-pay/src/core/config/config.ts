import { z } from 'zod';

const DEFAULT_PAYMENT_TTL_SECONDS = 900;

const booleanFlag = z.enum(['true', 'false']).default('false');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  HOST: z.string().min(1).default('::'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().min(1),
  MOCKPAY_API_KEY: z.string().min(1),
  MOCKPAY_WEBHOOK_SECRET: z.string().min(1),
  MOCKPAY_PUBLIC_URL: z.url(),
  MOCKPAY_PAYMENT_TTL_SECONDS: z.coerce.number().int().min(1).default(DEFAULT_PAYMENT_TTL_SECONDS),
  MOCKPAY_WEBHOOK_DUPLICATE: booleanFlag,
  MOCKPAY_WEBHOOK_DELAY_SECONDS: z.coerce.number().int().min(0).default(0),
  MOCKPAY_PANEL_PASSWORD: z.string().default(''),
});

export interface AppConfig {
  readonly port: number;
  readonly host: string;
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly logLevel: string;
  readonly databaseUrl: string;
  readonly apiKey: string;
  readonly webhookSecret: string;
  readonly publicUrl: string;
  readonly paymentTtlSeconds: number;
  readonly webhookDuplicate: boolean;
  readonly webhookDelaySeconds: number;
  readonly panelPassword: string;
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
    apiKey: data.MOCKPAY_API_KEY,
    webhookSecret: data.MOCKPAY_WEBHOOK_SECRET,
    publicUrl: data.MOCKPAY_PUBLIC_URL.replace(/\/+$/, ''),
    paymentTtlSeconds: data.MOCKPAY_PAYMENT_TTL_SECONDS,
    webhookDuplicate: data.MOCKPAY_WEBHOOK_DUPLICATE === 'true',
    webhookDelaySeconds: data.MOCKPAY_WEBHOOK_DELAY_SECONDS,
    panelPassword: data.MOCKPAY_PANEL_PASSWORD,
  };
}
