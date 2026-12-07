import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { reportingRoutes } from './api/routes.js';
import { PgSummaryRepository } from './data/repositories/pg-summary.repository.js';
import { PgTipListingRepository } from './data/repositories/pg-tip-listing.repository.js';
import { GetSummaryUseCase } from './domain/use-cases/get-summary.use-case.js';
import { ListTipsUseCase } from './domain/use-cases/list-tips.use-case.js';

export function createReporting({ db }: { db: Database }): FastifyPluginAsync {
  return reportingRoutes({
    listTips: new ListTipsUseCase(new PgTipListingRepository(db)),
    getSummary: new GetSummaryUseCase(new PgSummaryRepository(db)),
  });
}
