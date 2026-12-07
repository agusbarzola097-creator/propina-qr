import type { FastifyPluginAsync } from 'fastify';

const healthResponse = {
  type: 'object',
  required: ['status'],
  properties: { status: { type: 'string', enum: ['ok'] } },
} as const;

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', { config: { rateLimit: false }, schema: { response: { 200: healthResponse } } }, async () => ({
    status: 'ok' as const,
  }));
};
