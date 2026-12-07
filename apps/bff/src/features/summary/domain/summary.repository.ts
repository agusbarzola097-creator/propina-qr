import type { Summary, SummaryQuery } from '@propina/bff-contract';

export interface SummaryRepository {
  get(query: SummaryQuery): Promise<Summary>;
}
