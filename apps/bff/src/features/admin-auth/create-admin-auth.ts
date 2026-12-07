import type { FastifyPluginAsync } from 'fastify';
import type { AppConfig } from '../../core/config/config.js';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { adminAuthRoutes } from './api/routes.js';
import { HttpAdminCredentialsClient } from './data/http-admin-credentials.client.js';

export const createAdminAuth =
  (
    upstream: UpstreamClient,
    config: Pick<AppConfig, 'nodeEnv' | 'sessionTtlSeconds'>,
  ): FastifyPluginAsync =>
  async (app) => {
    await app.register(adminAuthRoutes, {
      prefix: '/admin',
      credentials: new HttpAdminCredentialsClient(upstream),
      cookie: { ttlSeconds: config.sessionTtlSeconds, secure: config.nodeEnv === 'production' },
    });
  };
