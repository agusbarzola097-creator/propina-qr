import { z } from 'zod';

const DEFAULT_SESSION_TTL_SECONDS = 28800;
const MAX_SESSION_TTL_SECONDS = 86400;
const MIN_SECRET_LENGTH = 32;

const csv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');

// An origin is scheme + host [+ port], with no path and no trailing slash: what a browser sends in Origin.
const isOrigin = (value: string): boolean => {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === value;
  } catch {
    return false;
  }
};

const booleanFlag = (fallback: boolean) =>
  z
    .enum(['true', 'false'])
    .default(fallback ? 'true' : 'false')
    .transform((value) => value === 'true');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  HOST: z.string().min(1).default('::'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  API_INTERNAL_URL: z.url(),
  INTERNAL_API_TOKEN: z.string().min(MIN_SECRET_LENGTH),
  SESSION_SECRET: z
    .string()
    .transform(csv)
    .pipe(z.array(z.string().min(MIN_SECRET_LENGTH)).min(1)),
  SESSION_TTL_SECONDS: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_SESSION_TTL_SECONDS)
    .default(DEFAULT_SESSION_TTL_SECONDS),
  CORS_ORIGINS: z
    .string()
    .transform(csv)
    .pipe(
      z
        .array(z.string().refine(isOrigin, { message: 'Must be an origin: scheme://host[:port]' }))
        .min(1),
    ),
  TIP_WEB_PUBLIC_URL: z.url(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
  COOKIE_SECURE: booleanFlag(true),
});

export interface AppConfig {
  readonly port: number;
  readonly host: string;
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly logLevel: string;
  readonly apiInternalUrl: string;
  readonly internalApiToken: string;
  /** First value signs, every value verifies (rotation). */
  readonly sessionSecrets: readonly string[];
  readonly sessionTtlSeconds: number;
  readonly corsOrigins: readonly string[];
  readonly tipWebPublicUrl: string;
  readonly trustProxyHops: number;
  /** The Secure attribute of the session cookie; off only where the stack is served over plain http. */
  readonly cookieSecure: boolean;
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
    apiInternalUrl: data.API_INTERNAL_URL.replace(/\/+$/, ''),
    internalApiToken: data.INTERNAL_API_TOKEN,
    sessionSecrets: data.SESSION_SECRET,
    sessionTtlSeconds: data.SESSION_TTL_SECONDS,
    corsOrigins: data.CORS_ORIGINS,
    tipWebPublicUrl: data.TIP_WEB_PUBLIC_URL.replace(/\/+$/, ''),
    trustProxyHops: data.TRUST_PROXY_HOPS,
    cookieSecure: data.COOKIE_SECURE,
  };
}
