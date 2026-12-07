import { DayRange } from '../day-range.value-object.js';
import type { TipListItem, TipStatus } from '../entities/tip-list-item.entity.js';
import type { TipListingRepository } from '../repositories/tip-listing.repository.js';

export interface ListTipsInput {
  readonly restaurantId?: string;
  readonly staffId?: string;
  readonly status?: TipStatus;
  readonly from?: string;
  readonly to?: string;
  readonly page: number;
  readonly pageSize: number;
}
export interface ListTipsOutput {
  readonly items: readonly TipListItem[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

export class ListTipsUseCase {
  constructor(private readonly tips: TipListingRepository) {}

  async execute(input: ListTipsInput): Promise<ListTipsOutput> {
    const range = DayRange.create(input.from, input.to);
    const { items, total } = await this.tips.list({ ...input, from: range.from, to: range.to });
    return { items, page: input.page, pageSize: input.pageSize, total };
  }
}
