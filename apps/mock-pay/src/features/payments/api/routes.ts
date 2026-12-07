import type { FastifyPluginAsync } from 'fastify';
import { registerJsonErrorHandler } from '../../../core/server/json-error-handler.js';
import { createPaymentsController, type PaymentsControllerDeps } from './payments.controller.js';
import {
  createPaymentBodySchema,
  errorResponseSchema,
  paymentParamsSchema,
  paymentResponseSchema,
} from './payments.schema.js';
import { requireApiKey } from './require-api-key.middleware.js';

export interface PaymentsRoutesOptions extends PaymentsControllerDeps {
  readonly apiKey: string;
}

export const paymentsRoutes: FastifyPluginAsync<PaymentsRoutesOptions> = async (app, options) => {
  const controller = createPaymentsController(options);
  registerJsonErrorHandler(app);
  app.addHook('onRequest', requireApiKey(options.apiKey));

  app.post(
    '/v1/payments',
    {
      schema: {
        body: createPaymentBodySchema,
        response: { 201: paymentResponseSchema, '4xx': errorResponseSchema },
      },
    },
    controller.create,
  );

  app.get(
    '/v1/payments/:id',
    {
      schema: {
        params: paymentParamsSchema,
        response: { 200: paymentResponseSchema, '4xx': errorResponseSchema },
      },
    },
    controller.get,
  );
};
