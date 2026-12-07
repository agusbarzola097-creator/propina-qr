import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './core/config/config.js';
import { RateLimitedError } from './core/errors/app-error.js';
import { UpstreamClient } from './core/http/upstream-client.js';
import { buildLoggerOptions } from './core/logger/logger-options.js';
import { registerErrorHandler } from './core/server/error-handler.js';
import { registerRequestHooks } from './core/server/request-hooks.js';
import { zodSerializerCompiler, zodValidatorCompiler } from './core/server/zod-type-provider.js';
import { createAdminAuth } from './features/admin-auth/create-admin-auth.js';
import { createAdminRestaurants } from './features/admin-restaurants/create-admin-restaurants.js';
import { createAdminStaff } from './features/admin-staff/create-admin-staff.js';
import { createAdminTips } from './features/admin-tips/create-admin-tips.js';
import { createHealth } from './features/health/create-health.js';
import { createMockPayWebhook } from './features/mock-pay-webhook/create-mock-pay-webhook.js';
import { createTip } from './features/tip/create-tip.js';

const DEFAULT_RATE_LIMIT = { max: 300, timeWindow: '1 minute' };
const CORS_METHODS = ['GET', 'HEAD', 'POST', 'PATCH', 'OPTIONS'];
const CORS_EXPOSED_HEADERS = ['Retry-After', 'Content-Disposition'];
const MS_PER_SECOND = 1000;

export function buildApp(config: AppConfig): FastifyInstance {
  const app: FastifyInstance = Fastify({
    logger: buildLoggerOptions(config),
    trustProxy: (_address: string, hop: number) => hop < config.trustProxyHops,
    requestIdHeader: 'x-request-id',
    genReqId: () => randomUUID(),
  });
  // Only JSON bodies exist in this contract; anything else is a 415.
  app.removeContentTypeParser('text/plain');
  app.setValidatorCompiler(zodValidatorCompiler);
  app.setSerializerCompiler(zodSerializerCompiler);
  registerErrorHandler(app);
  registerRequestHooks(app);

  app.register(cors, {
    origin: [...config.corsOrigins],
    methods: CORS_METHODS,
    exposedHeaders: CORS_EXPOSED_HEADERS,
  });
  app.register(cookie, { secret: [...config.sessionSecrets] });
  app.register(rateLimit, {
    ...DEFAULT_RATE_LIMIT,
    errorResponseBuilder: (_request, context) =>
      new RateLimitedError(Math.ceil(context.ttl / MS_PER_SECOND)),
  });

  const upstream = new UpstreamClient({
    baseUrl: config.apiInternalUrl,
    internalToken: config.internalApiToken,
  });
  app.register(createHealth());
  app.register(createTip(upstream));
  app.register(createAdminAuth(upstream, config));
  app.register(createAdminRestaurants(upstream));
  app.register(createAdminStaff(upstream, config));
  app.register(createAdminTips(upstream));
  app.register(createMockPayWebhook(upstream));
  return app;
}
