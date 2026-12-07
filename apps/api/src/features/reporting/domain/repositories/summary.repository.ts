import type { SummaryAggregates } from '../entities/build-summary.js';

export interface SummaryRepository {
  /** Approved tips only, those whose `paidAt` falls on a Buenos Aires day from `from` to `to`, both included. */
  aggregateApproved(range: { from: string; to: string }): Promise<SummaryAggregates>;
}
