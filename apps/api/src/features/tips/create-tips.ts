import type { FastifyPluginAsync } from 'fastify';
import type { AppConfig } from '../../core/config/config.js';
import type { Database } from '../../core/database/database.js';
import { createCheckout } from './checkout/create-checkout.js';
import { createSettlement, type ReconciliationOptions } from './settlement/create-settlement.js';

export type PaymentsConfig = Pick<
  AppConfig,
  | 'mockPayApiUrl'
  | 'mockPayApiKey'
  | 'mockPayWebhookSecret'
  | 'webhookNotificationUrl'
  | 'tipWebPublicUrl'
>;

export interface TipsTuning {
  readonly providerTimeoutMs: number;
  readonly reconciliation: ReconciliationOptions;
}

const SECOND_MS = 1_000;
const MINUTE_MS = 60 * SECOND_MS;

const PROVIDER_TIMEOUT_MS = 5 * SECOND_MS;
const RECONCILIATION_BATCH_SIZE = 50;
// Twice the worst case of one batch (every lookup times out), so a claimed tip is never
// claimed again by another instance while its batch is still being worked through.
const RECONCILIATION_LEASE_MS = 2 * RECONCILIATION_BATCH_SIZE * PROVIDER_TIMEOUT_MS;

// Production values: mock-pay gets 5 s to answer, and reconciliation looks every minute at
// tips that have been pending for 15.
export const DEFAULT_TIPS_TUNING: TipsTuning = {
  providerTimeoutMs: PROVIDER_TIMEOUT_MS,
  reconciliation: {
    intervalMs: MINUTE_MS,
    thresholdMs: 15 * MINUTE_MS,
    leaseMs: RECONCILIATION_LEASE_MS,
    batchSize: RECONCILIATION_BATCH_SIZE,
  },
};

export function createTips({
  db,
  config,
  tuning = DEFAULT_TIPS_TUNING,
}: {
  db: Database;
  config: PaymentsConfig;
  tuning?: TipsTuning;
}): FastifyPluginAsync {
  return async (app) => {
    await app.register(
      createCheckout({
        db,
        provider: {
          apiUrl: config.mockPayApiUrl,
          apiKey: config.mockPayApiKey,
          notificationUrl: config.webhookNotificationUrl,
          tipWebPublicUrl: config.tipWebPublicUrl,
          timeoutMs: tuning.providerTimeoutMs,
        },
      }),
    );
    await app.register(
      createSettlement({
        db,
        provider: {
          apiUrl: config.mockPayApiUrl,
          apiKey: config.mockPayApiKey,
          timeoutMs: tuning.providerTimeoutMs,
        },
        webhookSecret: config.mockPayWebhookSecret,
        reconciliation: tuning.reconciliation,
      }),
    );
  };
}
