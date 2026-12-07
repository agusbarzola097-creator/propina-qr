import { summaryQuerySchema, summarySchema } from '@propina/bff-contract';
import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { SummaryRepository } from '../domain/summary.repository.js';
import { SummaryController } from './summary.controller.js';

export interface SummaryRoutesOptions {
  readonly summary: SummaryRepository;
  readonly guard: preParsingAsyncHookHandler;
}

export const summaryRoutes: FastifyPluginAsync<SummaryRoutesOptions> = async (
  instance,
  { summary, guard },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new SummaryController(summary);
  app.addHook('preParsing', guard);

  app.get(
    '/',
    { schema: { querystring: summaryQuerySchema, response: { 200: summarySchema } } },
    (request) => controller.get(request.query),
  );
};
