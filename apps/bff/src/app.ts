import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import type { Writable } from 'node:stream';
import Fastify, { type FastifyInstance } from 'fastify';
import { requireAdmin } from './core/auth/require-admin.js';
import type { AppConfig } from './core/config/config.js';
import { RateLimitedError } from './core/errors/app-error.js';
import { UpstreamClient } from './core/http/upstream-client.js';
import { buildLoggerOptions } from './core/logger/logger-options.js';
import { registerErrorHandler } from './core/server/error-handler.js';
import { requestIdOf } from './core/server/request-id.js';
import { registerRequestHooks } from './core/server/request-hooks.js';
import { zodSerializerCompiler, zodValidatorCompiler } from './core/server/zod-type-provider.js';
import { createAdminSession } from './features/admin-session/create-admin-session.js';
import { createHealth } from './features/health/create-health.js';
import { createMockPayWebhook } from './features/mock-pay-webhook/create-mock-pay-webhook.js';
import { createRestaurants } from './features/restaurants/create-restaurants.js';
import { createStaff } from './features/staff/create-staff.js';
import { createSummary } from './features/summary/create-summary.js';
import { createTipping } from './features/tipping/create-tipping.js';
import { createTips } from './features/tips/create-tips.js';

const DEFAULT_RATE_LIMIT = { max: 300, timeWindow: '1 minute' };
const CORS_METHODS = ['GET', 'HEAD', 'POST', 'PATCH', 'OPTIONS'];
const CORS_EXPOSED_HEADERS = ['Retry-After', 'Content-Disposition'];
const MS_PER_SECOND = 1000;
// mock-pay calls the webhook server to server: no CORS (docs/contracts/bff-api.md).
const WEBHOOK_PATH_PREFIX = '/webhooks/';

// The router decodes the path, so /%77ebhooks/mock-pay reaches the webhook and must match here too.
function decodedPath(url: string): string {
  const path = url.split('?')[0] ?? url;
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
// Every body in the contract is a few hundred bytes; the webhook sets its own, larger limit.
const MAX_BODY_BYTES = 16 * 1024;

export function buildApp(config: AppConfig, logStream?: Writable): FastifyInstance {
  const app: FastifyInstance = Fastify({
    logger: { ...buildLoggerOptions(config), ...(logStream ? { stream: logStream } : {}) },
    trustProxy: (_address: string, hop: number) => hop < config.trustProxyHops,
    bodyLimit: MAX_BODY_BYTES,
    requestIdHeader: false,
    genReqId: requestIdOf,
  });
  // Only JSON bodies exist in this contract; anything else is a 415.
  app.removeContentTypeParser('text/plain');
  app.setValidatorCompiler(zodValidatorCompiler);
  app.setSerializerCompiler(zodSerializerCompiler);
  registerErrorHandler(app);
  registerRequestHooks(app);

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
  const guard = requireAdmin(config.sessionTtlSeconds);

  // The preflight route is global, so the webhook is excluded per request, not by plugin scope.
  app.register(cors, {
    delegator: (request, callback) =>
      callback(null, {
        origin: decodedPath(request.url).startsWith(WEBHOOK_PATH_PREFIX)
          ? false
          : [...config.corsOrigins],
        methods: CORS_METHODS,
        exposedHeaders: CORS_EXPOSED_HEADERS,
      }),
  });
  app.register(createHealth());
  app.register(createTipping(upstream));
  app.register(createAdminSession(upstream, config, guard));
  app.register(createRestaurants(upstream, guard));
  app.register(createStaff(upstream, config, guard));
  app.register(createTips(upstream, guard));
  app.register(createSummary(upstream, guard));
  app.register(createMockPayWebhook(upstream));
  return app;
}
