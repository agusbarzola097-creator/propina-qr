import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';

const healthResponse = z.object({ status: z.literal('ok') });

export const healthRoutes: FastifyPluginAsync = async (instance) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  app.get(
    '/health',
    { config: { rateLimit: false }, schema: { response: { 200: healthResponse } } },
    async () => ({ status: 'ok' as const }),
  );
};
