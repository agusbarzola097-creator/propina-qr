import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { HealthController } from './api/health.controller.js';
import { healthRoutes } from './api/routes.js';
import { PgDatabaseHealthRepository } from './data/pg-database-health.repository.js';
import { CheckHealthUseCase } from './domain/check-health.use-case.js';

export function createHealth({ db }: { db: Database }): FastifyPluginAsync {
  const useCase = new CheckHealthUseCase(new PgDatabaseHealthRepository(db));
  return healthRoutes(new HealthController(useCase));
}
