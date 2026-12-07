import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { summaryRoutes } from './api/routes.js';
import { HttpSummaryClient } from './data/http-summary.client.js';

export const createSummary =
  (upstream: UpstreamClient, guard: preParsingAsyncHookHandler): FastifyPluginAsync =>
  async (app) => {
    await app.register(summaryRoutes, {
      prefix: '/admin/summary',
      summary: new HttpSummaryClient(upstream),
      guard,
    });
  };
