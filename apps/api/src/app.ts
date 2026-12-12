import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { requireInternalToken } from './core/auth/internal-token.js';
import type { AppConfig } from './core/config/config.js';
import type { Database } from './core/database/database.js';
import { buildLoggerOptions } from './core/logger/logger-options.js';
import { registerErrorHandler } from './core/server/error-handler.js';
import { requireJsonContentType } from './core/server/require-json-content-type.js';
import { createAuth } from './features/auth/create-auth.js';
import { createHealth } from './features/health/create-health.js';
import { createReporting } from './features/reporting/create-reporting.js';
import { createRestaurants } from './features/restaurants/create-restaurants.js';
import { createStaff } from './features/staff/create-staff.js';
import { createTips, type PaymentsConfig, type TipsTuning } from './features/tips/create-tips.js';

export interface AppDependencies {
  readonly config: Pick<AppConfig, 'logLevel' | 'internalApiToken'> & PaymentsConfig;
  /** Timeouts and reconciliation timing; production values when omitted. */
  readonly tuning?: TipsTuning;
  readonly db: Database;
  /** Where log lines go; defaults to stdout. Tests read what the app logs through it. */
  readonly logStream?: { write(line: string): void };
}

const REQUEST_ID_HEADER = 'x-request-id';
// Fastify's default of 100 answers 414 before a route's own schema runs; the by-code route
// accepts up to 1024 so that a malformed code is a 404 like any unknown one.
const MAX_PARAM_LENGTH = 1024;

export function buildApp({ config, db, logStream, tuning }: AppDependencies): FastifyInstance {
  const app = Fastify({
    logger: { ...buildLoggerOptions(config), ...(logStream ? { stream: logStream } : {}) },
    requestIdHeader: REQUEST_ID_HEADER,
    routerOptions: { maxParamLength: MAX_PARAM_LENGTH },
  });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandler(app);
  requireInternalToken(app, { token: config.internalApiToken, publicRoutes: ['/health'] });
  requireJsonContentType(app);

  app.addHook('onSend', async (request, reply) => {
    reply.header(REQUEST_ID_HEADER, request.id);
  });

  app.register(createHealth({ db }));
  app.register(createAuth({ db }));
  app.register(createRestaurants({ db }));
  app.register(createStaff({ db }));
  app.register(createReporting({ db }));
  app.register(createTips({ db, config, ...(tuning ? { tuning } : {}) }));
  return app;
}
