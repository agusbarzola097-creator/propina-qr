import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { HealthController } from './health.controller.js';
import { healthOkSchema, healthUnavailableSchema } from './health.schema.js';

export const healthRoutes =
  (controller: HealthController): FastifyPluginAsync =>
  async (app) => {
    app
      .withTypeProvider<ZodTypeProvider>()
      .get(
        '/health',
        { schema: { response: { 200: healthOkSchema, 503: healthUnavailableSchema } } },
        async (_request, reply) => {
          const { statusCode, body } = await controller.check();
          return reply.code(statusCode).send(body);
        },
      );
  };
