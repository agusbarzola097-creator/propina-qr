import type {
  TipListingRepository,
  TipListPage,
  TipListQuery,
} from '../domain/repositories/tip-listing.repository.js';

export class FakeTipListingRepository implements TipListingRepository {
  readonly queries: TipListQuery[] = [];

  async list(query: TipListQuery): Promise<TipListPage> {
    this.queries.push(query);
    return { items: [], total: 0 };
  }
}
