import type { FastifyPluginAsync } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { adminTipsRoutes } from './api/routes.js';
import { HttpAdminTipClient } from './data/http-admin-tip.client.js';

export const createAdminTips =
  (upstream: UpstreamClient): FastifyPluginAsync =>
  async (app) => {
    await app.register(adminTipsRoutes, {
      prefix: '/admin',
      tips: new HttpAdminTipClient(upstream),
    });
  };
