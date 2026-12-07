import { adminTipPageSchema, listTipsQuerySchema } from '@propina/bff-contract';
import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { TipRepository } from '../domain/tip.repository.js';
import { TipsController } from './tips.controller.js';

export interface TipsRoutesOptions {
  readonly tips: TipRepository;
  readonly guard: preParsingAsyncHookHandler;
}

export const tipsRoutes: FastifyPluginAsync<TipsRoutesOptions> = async (
  instance,
  { tips, guard },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new TipsController(tips);
  app.addHook('preParsing', guard);

  app.get(
    '/',
    { schema: { querystring: listTipsQuerySchema, response: { 200: adminTipPageSchema } } },
    (request) => controller.list(request.query),
  );
};
