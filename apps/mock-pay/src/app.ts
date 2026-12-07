import Fastify, { type FastifyInstance } from 'fastify';
import { systemClock, type Clock } from './core/clock/clock.js';
import type { AppConfig } from './core/config/config.js';
import type { Database } from './core/database/database.js';
import { buildLoggerOptions } from './core/logger/logger-options.js';
import { registerPeriodicJob } from './core/scheduler/register-scheduler.js';
import { createCheckout } from './features/checkout/create-checkout.js';
import { createHealth } from './features/health/create-health.js';
import { createPanel } from './features/panel/create-panel.js';
import { createPayments } from './features/payments/create-payments.js';
import type { WebhookSender } from './features/webhooks/domain/webhook-sender.repository.js';
import { createWebhooks } from './features/webhooks/create-webhooks.js';

const DISPATCH_INTERVAL_MS = 2000;
const EXPIRY_INTERVAL_MS = 30_000;

export interface AppDependencies {
  readonly config: AppConfig;
  readonly db: Database;
  readonly clock?: Clock;
  readonly webhookSender?: WebhookSender;
  /** Off in tests, which drive one tick of each job by hand. */
  readonly runWorkers?: boolean;
}

export interface Jobs {
  dispatchWebhooks(): Promise<void>;
  expirePayments(): Promise<void>;
}

export function buildApp(deps: AppDependencies): { app: FastifyInstance; jobs: Jobs } {
  const { config, db } = deps;
  const clock = deps.clock ?? systemClock;
  const app = Fastify({
    logger: buildLoggerOptions(config),
    // Strict types: an amount sent as "200" is rejected, not coerced.
    ajv: { customOptions: { coerceTypes: false } },
  });

  const payments = createPayments({
    db,
    clock,
    apiKey: config.apiKey,
    publicUrl: config.publicUrl,
    paymentTtlSeconds: config.paymentTtlSeconds,
    webhookPolicy: {
      duplicate: config.webhookDuplicate,
      delaySeconds: config.webhookDelaySeconds,
    },
  });
  const { dispatchWebhooks } = createWebhooks({
    db,
    clock,
    secret: config.webhookSecret,
    ...(deps.webhookSender ? { sender: deps.webhookSender } : {}),
  });

  app.register(createHealth(db));
  app.register(payments.plugin);
  app.register(
    createCheckout({
      clock,
      getPayment: payments.getPayment,
      confirmPayment: payments.confirmPayment,
    }),
  );
  app.register(
    createPanel({
      db,
      password: config.panelPassword,
      webhookDuplicate: config.webhookDuplicate,
      webhookDelaySeconds: config.webhookDelaySeconds,
    }),
  );

  const jobs: Jobs = {
    dispatchWebhooks: async () => void (await dispatchWebhooks.execute()),
    expirePayments: async () => void (await payments.expirePayments.execute()),
  };
  if (deps.runWorkers ?? true) {
    registerPeriodicJob(app, {
      name: 'dispatch-webhooks',
      intervalMs: DISPATCH_INTERVAL_MS,
      run: jobs.dispatchWebhooks,
    });
    registerPeriodicJob(app, {
      name: 'expire-payments',
      intervalMs: EXPIRY_INTERVAL_MS,
      run: jobs.expirePayments,
    });
  }
  return { app, jobs };
}
