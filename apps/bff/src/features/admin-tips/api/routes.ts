import {
  adminTipPageSchema,
  listTipsQuerySchema,
  summaryQuerySchema,
  summarySchema,
} from '@propina/bff-contract';
import type { FastifyPluginAsync } from 'fastify';
import { requireSession } from '../../../core/auth/require-session.js';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { AdminTipRepository } from '../domain/admin-tip.repository.js';

export interface AdminTipsRoutesOptions {
  readonly tips: AdminTipRepository;
}

export const adminTipsRoutes: FastifyPluginAsync<AdminTipsRoutesOptions> = async (
  instance,
  { tips },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  app.addHook('preValidation', requireSession);

  app.get(
    '/tips',
    { schema: { querystring: listTipsQuerySchema, response: { 200: adminTipPageSchema } } },
    (request) => tips.listTips(request.query),
  );

  app.get(
    '/summary',
    { schema: { querystring: summaryQuerySchema, response: { 200: summarySchema } } },
    (request) => tips.getSummary(request.query),
  );
};
