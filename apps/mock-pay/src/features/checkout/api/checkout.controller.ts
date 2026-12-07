import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CheckoutAction } from '../domain/checkout-payment.repository.js';
import type { ConfirmCheckoutUseCase } from '../domain/use-cases/confirm-checkout.use-case.js';
import type { ViewCheckoutUseCase } from '../domain/use-cases/view-checkout.use-case.js';
import { renderCheckoutPage } from './views/checkout-page.view.js';

export interface CheckoutControllerDeps {
  readonly viewCheckout: ViewCheckoutUseCase;
  readonly confirmCheckout: ConfirmCheckoutUseCase;
}

type IdParams = { Params: { id: string } };

export function createCheckoutController({
  viewCheckout,
  confirmCheckout,
}: CheckoutControllerDeps) {
  return {
    async show(request: FastifyRequest<IdParams>, reply: FastifyReply) {
      const view = await viewCheckout.execute({ paymentId: request.params.id });
      return reply.type('text/html; charset=utf-8').send(renderCheckoutPage(view));
    },

    async confirm(
      request: FastifyRequest<IdParams & { Body: { action: CheckoutAction } }>,
      reply: FastifyReply,
    ) {
      const { redirectTo } = await confirmCheckout.execute({
        paymentId: request.params.id,
        action: request.body.action,
      });
      return reply.redirect(redirectTo, 303);
    },
  };
}
