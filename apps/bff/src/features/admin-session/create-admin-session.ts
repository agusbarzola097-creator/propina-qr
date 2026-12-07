import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import { nowInSeconds } from '../../core/auth/session.js';
import type { AppConfig } from '../../core/config/config.js';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { adminSessionRoutes } from './api/routes.js';
import { HttpAdminCredentialsClient } from './data/http-admin-credentials.client.js';
import { LoginUseCase } from './domain/login.use-case.js';

export const createAdminSession =
  (
    upstream: UpstreamClient,
    config: Pick<AppConfig, 'cookieSecure' | 'sessionTtlSeconds'>,
    guard: preParsingAsyncHookHandler,
  ): FastifyPluginAsync =>
  async (app) => {
    await app.register(adminSessionRoutes, {
      prefix: '/admin',
      login: new LoginUseCase(
        new HttpAdminCredentialsClient(upstream),
        config.sessionTtlSeconds,
        nowInSeconds,
      ),
      cookie: { ttlSeconds: config.sessionTtlSeconds, secure: config.cookieSecure },
      guard,
    });
  };
