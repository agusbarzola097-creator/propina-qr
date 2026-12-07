import type { FastifyPluginAsync } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { tippingRoutes } from './api/routes.js';
import { HttpTipClient } from './data/http-tip.client.js';
import { GetTipStaffUseCase } from './domain/get-tip-staff.use-case.js';

export const createTipping =
  (upstream: UpstreamClient): FastifyPluginAsync =>
  async (app) => {
    const tips = new HttpTipClient(upstream);
    await app.register(tippingRoutes, {
      prefix: '/tip',
      tips,
      getTipStaff: new GetTipStaffUseCase(tips),
    });
  };
