import type { FastifyPluginAsync } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { mockPayWebhookRoutes } from './api/routes.js';
import { HttpWebhookForwardClient } from './data/http-webhook-forward.client.js';

export const createMockPayWebhook =
  (upstream: UpstreamClient): FastifyPluginAsync =>
  async (app) => {
    await app.register(mockPayWebhookRoutes, {
      prefix: '/webhooks',
      webhook: new HttpWebhookForwardClient(upstream),
    });
  };
