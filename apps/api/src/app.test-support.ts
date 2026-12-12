import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import {
  createTestDatabase,
  type TestDatabase,
} from './core/database/pglite-test-database.test-support.js';
import {
  DEFAULT_RECONCILE_INTERVAL_SECONDS,
  DEFAULT_RECONCILE_PENDING_AFTER_SECONDS,
} from './core/config/config.js';
import {
  tuningFromConfig,
  type PaymentsConfig,
  type TipsTuning,
} from './features/tips/create-tips.js';
import { FAKE_MOCK_PAY_API_KEY } from './features/tips/testing/fake-mock-pay.test-support.js';
import { seedDatabase } from './seed-database.js';

export const TEST_INTERNAL_TOKEN = 'test-internal-token-0123456789';
export const TEST_ADMIN_EMAIL = 'admin@example.com';
export const TEST_ADMIN_PASSWORD = 'seed-password-for-tests';

export const TEST_WEBHOOK_SECRET = 'test-webhook-secret-0123456789';
export const TEST_TIP_WEB_URL = 'http://tip-web.test';
export const TEST_NOTIFICATION_URL = 'http://bff.test/webhooks/mock-pay';

export const authHeaders = { 'x-internal-token': TEST_INTERNAL_TOKEN };

export function buildTestConfig(
  overrides: {
    logLevel?: string;
    mockPayApiUrl?: string | undefined;
    reconcileIntervalSeconds?: number;
    reconcilePendingAfterSeconds?: number;
  } = {},
): PaymentsConfig & { logLevel: string; internalApiToken: string } {
  return {
    logLevel: overrides.logLevel ?? 'silent',
    internalApiToken: TEST_INTERNAL_TOKEN,
    mockPayApiUrl: overrides.mockPayApiUrl ?? 'http://127.0.0.1:1',
    mockPayApiKey: FAKE_MOCK_PAY_API_KEY,
    mockPayWebhookSecret: TEST_WEBHOOK_SECRET,
    webhookNotificationUrl: TEST_NOTIFICATION_URL,
    tipWebPublicUrl: TEST_TIP_WEB_URL,
    reconcileIntervalSeconds:
      overrides.reconcileIntervalSeconds ?? DEFAULT_RECONCILE_INTERVAL_SECONDS,
    reconcilePendingAfterSeconds:
      overrides.reconcilePendingAfterSeconds ?? DEFAULT_RECONCILE_PENDING_AFTER_SECONDS,
  };
}

export interface TestApp {
  readonly app: FastifyInstance;
  readonly database: TestDatabase;
  /** Truncates every table; with `seed`, loads the seed data again. */
  reset(options?: { seed?: boolean }): Promise<void>;
  close(): Promise<void>;
}

export interface TestAppOptions {
  /** Where the api finds mock-pay; unreachable by default. */
  readonly mockPayUrl?: string;
  /** Turns logging on and sends it here, for tests that read what the app logs. */
  readonly logStream?: { write(line: string): void };
  readonly tuning?: Partial<Omit<TipsTuning, 'reconciliation'>> & {
    readonly reconciliation?: Partial<TipsTuning['reconciliation']>;
  };
}

// A reconciliation interval this long never fires inside a test; those that need it set their own.
const IDLE_INTERVAL_MS = 60 * 60 * 1_000;

export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
  const database = await createTestDatabase();
  const config = buildTestConfig({
    mockPayApiUrl: options.mockPayUrl,
    ...(options.logStream ? { logLevel: 'info' } : {}),
  });
  const defaults = tuningFromConfig(config);
  const app = buildApp({
    config,
    ...(options.logStream ? { logStream: options.logStream } : {}),
    tuning: {
      ...defaults,
      ...options.tuning,
      reconciliation: {
        ...defaults.reconciliation,
        intervalMs: IDLE_INTERVAL_MS,
        ...options.tuning?.reconciliation,
      },
    },
    db: database.db,
  });
  await app.ready();
  return {
    app,
    database,
    reset: async (options) => {
      await database.reset();
      if (options?.seed) {
        await seedDatabase(database.db, {
          adminEmail: TEST_ADMIN_EMAIL,
          adminPassword: TEST_ADMIN_PASSWORD,
        });
      }
    },
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
