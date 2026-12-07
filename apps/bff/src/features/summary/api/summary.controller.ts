import type { Summary, SummaryQuery } from '@propina/bff-contract';
import type { SummaryRepository } from '../domain/summary.repository.js';

export class SummaryController {
  constructor(private readonly summary: SummaryRepository) {}

  get(query: SummaryQuery): Promise<Summary> {
    return this.summary.get(query);
  }
}
