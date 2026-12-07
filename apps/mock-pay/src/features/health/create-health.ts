import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { healthRoutes } from './api/routes.js';
import { DrizzleHealthRepository } from './data/drizzle-health.repository.js';
import { CheckHealthUseCase } from './domain/check-health.use-case.js';

export function createHealth(db: Database): FastifyPluginAsync {
  const checkHealth = new CheckHealthUseCase(new DrizzleHealthRepository(db));
  return async (app) => {
    await app.register(healthRoutes, { checkHealth });
  };
}
