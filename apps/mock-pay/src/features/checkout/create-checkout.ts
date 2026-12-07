import type { FastifyPluginAsync } from 'fastify';
import type { Clock } from '../../core/clock/clock.js';
import type { ConfirmPaymentUseCase } from '../payments/domain/use-cases/confirm-payment.use-case.js';
import type { GetPaymentUseCase } from '../payments/domain/use-cases/get-payment.use-case.js';
import { checkoutRoutes } from './api/routes.js';
import { PaymentsFeatureCheckoutRepository } from './data/payments-feature-checkout.repository.js';
import { ConfirmCheckoutUseCase } from './domain/use-cases/confirm-checkout.use-case.js';
import { ViewCheckoutUseCase } from './domain/use-cases/view-checkout.use-case.js';

export interface CheckoutDeps {
  readonly clock: Clock;
  readonly getPayment: GetPaymentUseCase;
  readonly confirmPayment: ConfirmPaymentUseCase;
}

export function createCheckout(deps: CheckoutDeps): FastifyPluginAsync {
  const payments = new PaymentsFeatureCheckoutRepository(deps.getPayment, deps.confirmPayment);
  return async (app) => {
    await app.register(checkoutRoutes, {
      viewCheckout: new ViewCheckoutUseCase(payments, deps.clock),
      confirmCheckout: new ConfirmCheckoutUseCase(payments),
    });
  };
}
