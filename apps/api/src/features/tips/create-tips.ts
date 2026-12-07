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

// Production values: mock-pay gets 5 s to create a payment, and reconciliation looks every
// minute at tips that have been pending for 15.
export const DEFAULT_TIPS_TUNING: TipsTuning = {
  providerTimeoutMs: 5 * SECOND_MS,
  reconciliation: {
    intervalMs: MINUTE_MS,
    thresholdMs: 15 * MINUTE_MS,
    leaseMs: MINUTE_MS,
    batchSize: 50,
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
