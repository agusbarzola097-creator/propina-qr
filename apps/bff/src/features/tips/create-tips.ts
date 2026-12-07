import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { tipsRoutes } from './api/routes.js';
import { HttpTipClient } from './data/http-tip.client.js';

export const createTips =
  (upstream: UpstreamClient, guard: preParsingAsyncHookHandler): FastifyPluginAsync =>
  async (app) => {
    await app.register(tipsRoutes, {
      prefix: '/admin/tips',
      tips: new HttpTipClient(upstream),
      guard,
    });
  };
