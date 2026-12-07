import type { FastifyPluginAsync } from 'fastify';
import type { CheckHealthUseCase } from '../domain/check-health.use-case.js';

const healthResponse = (status: 'ok' | 'unavailable') =>
  ({
    type: 'object',
    required: ['status'],
    properties: { status: { type: 'string', enum: [status] } },
  }) as const;

export interface HealthRoutesOptions {
  readonly checkHealth: CheckHealthUseCase;
}

export const healthRoutes: FastifyPluginAsync<HealthRoutesOptions> = async (app, options) => {
  app.get(
    '/health',
    { schema: { response: { 200: healthResponse('ok'), 503: healthResponse('unavailable') } } },
    async (_request, reply) => {
      const { status } = await options.checkHealth.execute();
      return reply.status(status === 'ok' ? 200 : 503).send({ status });
    },
  );
};
