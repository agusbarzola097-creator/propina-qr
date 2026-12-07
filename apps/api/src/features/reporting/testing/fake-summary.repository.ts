import type { SummaryAggregates } from '../domain/entities/build-summary.js';
import type { SummaryRepository } from '../domain/repositories/summary.repository.js';

export class FakeSummaryRepository implements SummaryRepository {
  readonly requestedRanges: { from: string; to: string }[] = [];

  constructor(private readonly aggregates: SummaryAggregates) {}

  async aggregateApproved(range: { from: string; to: string }): Promise<SummaryAggregates> {
    this.requestedRanges.push(range);
    return this.aggregates;
  }
}
