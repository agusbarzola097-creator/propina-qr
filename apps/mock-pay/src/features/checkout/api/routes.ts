import formbody from '@fastify/formbody';
import type { FastifyPluginAsync } from 'fastify';
import { mapError } from '../../../core/server/map-error.js';
import { createCheckoutController, type CheckoutControllerDeps } from './checkout.controller.js';
import { checkoutParamsSchema, confirmBodySchema } from './checkout.schema.js';
import { renderCheckoutError } from './views/checkout-page.view.js';

const PAGE_MESSAGES: Record<number, string> = {
  400: 'La solicitud no es válida.',
  404: 'No encontramos este pago.',
};
const FALLBACK_MESSAGE = 'Algo salió mal. Probá de nuevo en un momento.';

export const checkoutRoutes: FastifyPluginAsync<CheckoutControllerDeps> = async (app, options) => {
  const controller = createCheckoutController(options);
  await app.register(formbody);

  app.addHook('onSend', async (_request, reply) => {
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'no-referrer');
  });

  app.setErrorHandler((error, request, reply) => {
    const { status } = mapError(error);
    if (status >= 500) request.log.error({ err: error }, 'request failed');
    return reply
      .status(status)
      .type('text/html; charset=utf-8')
      .send(renderCheckoutError(PAGE_MESSAGES[status] ?? FALLBACK_MESSAGE));
  });

  app.get('/checkout/:id', { schema: { params: checkoutParamsSchema } }, controller.show);
  app.post(
    '/checkout/:id/confirm',
    { schema: { params: checkoutParamsSchema, body: confirmBodySchema } },
    controller.confirm,
  );
};
