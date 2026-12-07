import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './core/config/config.js';
import { buildLoggerOptions } from './core/logger/logger-options.js';
import { createHealth } from './features/health/create-health.js';

export function buildApp(config: Pick<AppConfig, 'logLevel'>): FastifyInstance {
  const app = Fastify({ logger: buildLoggerOptions(config) });
  app.register(createHealth());
  return app;
}
