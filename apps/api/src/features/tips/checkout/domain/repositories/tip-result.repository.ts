import type { TipStatus } from '../../../domain/tip.entity.js';

export interface TipResult {
  readonly id: string;
  readonly status: TipStatus;
  readonly amountCents: number;
  readonly currency: string;
  readonly staffDisplayName: string;
  readonly staffPublicCode: string;
  readonly restaurantName: string;
  readonly paidAt: Date | null;
}

export interface TipResultRepository {
  findResultById(tipId: string): Promise<TipResult | null>;
}
