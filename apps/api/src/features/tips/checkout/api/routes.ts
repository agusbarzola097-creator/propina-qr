import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { TipsController, type TipUseCases } from './tips.controller.js';
import {
  createTipBodySchema,
  createTipHeadersSchema,
  createTipResponseSchema,
  tipParamsSchema,
  tipResultSchema,
} from './tips.schema.js';

export const tipRoutes =
  (useCases: TipUseCases): FastifyPluginAsync =>
  async (app) => {
    const typed = app.withTypeProvider<ZodTypeProvider>();
    const controller = new TipsController(useCases);

    typed.post(
      '/v1/tips',
      {
        schema: {
          headers: createTipHeadersSchema,
          body: createTipBodySchema,
          response: { 201: createTipResponseSchema },
        },
      },
      async (request, reply) =>
        reply
          .code(201)
          .send(await controller.create(request.headers['idempotency-key'], request.body)),
    );
    typed.get(
      '/v1/tips/:tipId',
      { schema: { params: tipParamsSchema, response: { 200: tipResultSchema } } },
      (request) => controller.get(request.params),
    );
  };
