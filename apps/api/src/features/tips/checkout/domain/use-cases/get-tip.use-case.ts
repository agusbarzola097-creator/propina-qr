import { TipNotFoundError } from '../../../domain/tip-not-found.error.js';
import type { TipResult, TipResultRepository } from '../repositories/tip-result.repository.js';

export interface GetTipInput {
  readonly tipId: string;
}
export interface GetTipOutput {
  readonly tip: TipResult;
}

export class GetTipUseCase {
  constructor(private readonly tips: TipResultRepository) {}

  async execute(input: GetTipInput): Promise<GetTipOutput> {
    const tip = await this.tips.findResultById(input.tipId);
    if (!tip) throw new TipNotFoundError();
    return { tip };
  }
}
