import { buildSummary } from '../entities/build-summary.js';
import { DayRange } from '../day-range.value-object.js';
import type { Summary } from '../entities/summary.entity.js';
import type { SummaryRepository } from '../repositories/summary.repository.js';

export interface GetSummaryInput {
  readonly from: string;
  readonly to: string;
}
export interface GetSummaryOutput {
  readonly summary: Summary;
}

export class GetSummaryUseCase {
  constructor(private readonly summaries: SummaryRepository) {}

  async execute(input: GetSummaryInput): Promise<GetSummaryOutput> {
    DayRange.create(input.from, input.to);
    const aggregates = await this.summaries.aggregateApproved(input);
    return { summary: buildSummary(input, aggregates) };
  }
}
