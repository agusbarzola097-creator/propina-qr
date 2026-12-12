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
  | 'reconcileIntervalSeconds'
  | 'reconcilePendingAfterSeconds'
>;

export interface TipsTuning {
  readonly providerTimeoutMs: number;
  readonly reconciliation: ReconciliationOptions;
}

const SECOND_MS = 1_000;

const PROVIDER_TIMEOUT_MS = 5 * SECOND_MS;
const RECONCILIATION_BATCH_SIZE = 50;
// Twice the worst case of one batch (every lookup times out), so a claimed tip is never
// claimed again by another instance while its batch is still being worked through. It does
// not depend on the interval: the scheduler never overlaps runs within an instance.
const RECONCILIATION_LEASE_MS = 2 * RECONCILIATION_BATCH_SIZE * PROVIDER_TIMEOUT_MS;

export function tuningFromConfig(config: PaymentsConfig): TipsTuning {
  return {
    providerTimeoutMs: PROVIDER_TIMEOUT_MS,
    reconciliation: {
      intervalMs: config.reconcileIntervalSeconds * SECOND_MS,
      thresholdMs: config.reconcilePendingAfterSeconds * SECOND_MS,
      leaseMs: RECONCILIATION_LEASE_MS,
      batchSize: RECONCILIATION_BATCH_SIZE,
    },
  };
}

export function createTips({
  db,
  config,
  tuning = tuningFromConfig(config),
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
          timeoutMs: tuning.providerTimeoutMs,
        },
        callbacks: {
          notificationUrl: config.webhookNotificationUrl,
          returnBaseUrl: config.tipWebPublicUrl,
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
