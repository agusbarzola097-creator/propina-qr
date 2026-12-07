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

export interface AppDependencies {
  readonly config: Pick<AppConfig, 'logLevel' | 'internalApiToken'>;
  readonly db: Database;
}

const REQUEST_ID_HEADER = 'x-request-id';

export function buildApp({ config, db }: AppDependencies): FastifyInstance {
  const app = Fastify({
    logger: buildLoggerOptions(config),
    requestIdHeader: REQUEST_ID_HEADER,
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
  return app;
}
