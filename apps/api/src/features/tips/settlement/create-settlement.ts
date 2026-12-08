import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../../core/database/database.js';
import {
  startIntervalTask,
  type IntervalTask,
} from '../../../core/scheduler/interval-scheduler.js';
import { webhookRoutes } from './api/routes.js';
import { WebhookController } from './api/webhook.controller.js';
import {
  HttpPaymentProviderClient,
  type MockPayReadConfig,
} from './data/http-payment-provider.client.js';
import { PgTipSettlementRepository } from './data/pg-tip-settlement.repository.js';
import { ReceivePaymentWebhookUseCase } from './domain/use-cases/receive-payment-webhook.use-case.js';
import {
  ReconcilePendingTipsUseCase,
  type ReconciliationTiming,
} from './domain/use-cases/reconcile-pending-tips.use-case.js';

export interface ReconciliationOptions extends ReconciliationTiming {
  readonly intervalMs: number;
  readonly batchSize: number;
}

export interface SettlementOptions {
  readonly db: Database;
  readonly provider: MockPayReadConfig;
  readonly webhookSecret: string;
  readonly reconciliation: ReconciliationOptions;
}

export function createSettlement({
  db,
  provider,
  webhookSecret,
  reconciliation,
}: SettlementOptions): FastifyPluginAsync {
  return async (app) => {
    const settlement = new PgTipSettlementRepository(db);
    const receive = new ReceivePaymentWebhookUseCase(settlement, app.log);
    await app.register(webhookRoutes(new WebhookController(receive, webhookSecret)));

    const reconcile = new ReconcilePendingTipsUseCase(
      settlement,
      new HttpPaymentProviderClient(provider),
      app.log,
      reconciliation,
    );
    let task: IntervalTask | undefined;
    app.addHook('onReady', async () => {
      task = startIntervalTask({
        intervalMs: reconciliation.intervalMs,
        run: async () => {
          await reconcile.execute({ batchSize: reconciliation.batchSize });
        },
        onError: (error) => app.log.error({ err: error }, 'reconciliation run failed'),
      });
    });
    app.addHook('onClose', async () => {
      await task?.stop();
    });
  };
}
