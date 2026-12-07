import type { TipListItem, TipStatus } from '../entities/tip-list-item.entity.js';

export interface TipListQuery {
  readonly restaurantId?: string;
  readonly staffId?: string;
  readonly status?: TipStatus;
  /** Calendar days over `createdAt`, in Buenos Aires time, both ends included. */
  readonly from?: string;
  readonly to?: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface TipListPage {
  readonly items: readonly TipListItem[];
  readonly total: number;
}

export interface TipListingRepository {
  /** Newest first by `createdAt`, then `id`. */
  list(query: TipListQuery): Promise<TipListPage>;
}
