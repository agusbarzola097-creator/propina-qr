import { sql } from 'drizzle-orm';
import { buildApp, type Jobs } from '../app.js';
import type { AppConfig } from '../core/config/config.js';
import type { DatabaseHandle } from '../core/database/database.js';
import { FakeWebhookSender } from '../features/webhooks/testing/fake-webhook.repository.js';
import type { WebhookResponse } from '../features/webhooks/domain/repositories/webhook-sender.repository.js';
import { createTestDatabase } from './pglite-database.js';
import { TEST_API_KEY, testConfig } from './test-config.js';

export const START = new Date('2026-12-07T15:00:00.000Z');

export interface TestApp {
  readonly app: ReturnType<typeof buildApp>['app'];
  readonly jobs: Jobs;
  readonly database: DatabaseHandle;
  readonly sender: FakeWebhookSender;
  readonly responses: WebhookResponse[];
  advance(milliseconds: number): void;
  reset(): Promise<void>;
  close(): Promise<void>;
}

export const authHeaders = (idempotencyKey?: string) => ({
  authorization: `Bearer ${TEST_API_KEY}`,
  ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
});

export const paymentBody = (overrides: Record<string, unknown> = {}) => ({
  amount: 200000,
  currency: 'ARS',
  description: 'Propina para Ana Pérez en Bar Central',
  external_reference: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
  notification_url: 'https://receiver.test/webhooks/mock-pay',
  return_url: 'https://merchant.test/resultado/0b5f2a9e',
  ...overrides,
});

// One PGlite per test file; `reset()` empties the tables between tests.
export async function createTestApp(config: Partial<AppConfig> = {}): Promise<TestApp> {
  const database = await createTestDatabase();
  let now = START;
  const responses: WebhookResponse[] = [];
  const sender = new FakeWebhookSender(responses);
  const { app, jobs } = buildApp({
    config: testConfig(config),
    db: database.db,
    clock: () => now,
    webhookSender: sender,
    runWorkers: false,
  });
  await app.ready();
  return {
    app,
    jobs,
    database,
    sender,
    responses,
    advance: (milliseconds) => void (now = new Date(now.getTime() + milliseconds)),
    reset: async () => {
      now = START;
      sender.sent.length = 0;
      responses.length = 0;
      await database.db.execute(
        sql`TRUNCATE webhook_deliveries, webhook_events, payments RESTART IDENTITY CASCADE`,
      );
    },
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
