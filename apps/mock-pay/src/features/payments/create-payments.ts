import type { FastifyPluginAsync } from 'fastify';
import type { Clock } from '../../core/clock/clock.js';
import type { Database } from '../../core/database/database.js';
import { paymentsRoutes } from './api/routes.js';
import { DrizzlePaymentRepository } from './data/drizzle-payment.repository.js';
import type { WebhookPolicy } from './domain/entities/payment-notification.entity.js';
import { ConfirmPaymentUseCase } from './domain/use-cases/confirm-payment.use-case.js';
import { CreatePaymentUseCase } from './domain/use-cases/create-payment.use-case.js';
import { ExpirePaymentsUseCase } from './domain/use-cases/expire-payments.use-case.js';
import { GetPaymentUseCase } from './domain/use-cases/get-payment.use-case.js';

export interface PaymentsDeps {
  readonly db: Database;
  readonly clock: Clock;
  readonly apiKey: string;
  readonly publicUrl: string;
  readonly paymentTtlSeconds: number;
  readonly webhookPolicy: WebhookPolicy;
}

export interface Payments {
  readonly plugin: FastifyPluginAsync;
  readonly getPayment: GetPaymentUseCase;
  readonly confirmPayment: ConfirmPaymentUseCase;
  readonly expirePayments: ExpirePaymentsUseCase;
}

export function createPayments(deps: PaymentsDeps): Payments {
  const repository = new DrizzlePaymentRepository(deps.db);
  const getPayment = new GetPaymentUseCase(repository);
  const createPayment = new CreatePaymentUseCase(repository, deps.clock, deps.paymentTtlSeconds);
  return {
    plugin: async (app) => {
      await app.register(paymentsRoutes, {
        createPayment,
        getPayment,
        publicUrl: deps.publicUrl,
        apiKey: deps.apiKey,
      });
    },
    getPayment,
    confirmPayment: new ConfirmPaymentUseCase(repository, deps.clock, deps.webhookPolicy),
    expirePayments: new ExpirePaymentsUseCase(repository, deps.clock, deps.webhookPolicy),
  };
}
