import { and, count, desc, eq, type SQL } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import { readSnapshot } from '../../../../core/database/read-snapshot.js';
import { restaurantsTable } from '../../../restaurants/data/restaurant.model.js';
import { staffTable } from '../../../staff/data/staff.model.js';
import { tipsTable } from '../../../tips/data/models/tip.model.js';
import type {
  TipListingRepository,
  TipListPage,
  TipListQuery,
} from '../../domain/repositories/tip-listing.repository.js';
import { fromDayCondition, toDayCondition } from '../buenos-aires-days.mapper.js';
import { toTipListItem } from '../tip-list-item.mapper.js';

const selection = {
  id: tipsTable.id,
  status: tipsTable.status,
  amountCents: tipsTable.amountCents,
  currency: tipsTable.currency,
  message: tipsTable.message,
  payerName: tipsTable.payerName,
  staffId: tipsTable.staffId,
  staffDisplayName: staffTable.displayName,
  restaurantId: tipsTable.restaurantId,
  restaurantName: restaurantsTable.name,
  providerPaymentId: tipsTable.providerPaymentId,
  createdAt: tipsTable.createdAt,
  paidAt: tipsTable.paidAt,
};

function buildFilters(query: TipListQuery): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.restaurantId !== undefined) {
    conditions.push(eq(tipsTable.restaurantId, query.restaurantId));
  }
  if (query.staffId !== undefined) conditions.push(eq(tipsTable.staffId, query.staffId));
  if (query.status !== undefined) conditions.push(eq(tipsTable.status, query.status));
  if (query.from !== undefined) conditions.push(fromDayCondition(tipsTable.createdAt, query.from));
  if (query.to !== undefined) conditions.push(toDayCondition(tipsTable.createdAt, query.to));
  return and(...conditions);
}

export class PgTipListingRepository implements TipListingRepository {
  constructor(private readonly db: Database) {}

  // Served by tips_created_at_id_idx, tips_staff_id_created_at_idx and tips_restaurant_id_created_at_idx.
  async list(query: TipListQuery): Promise<TipListPage> {
    const where = buildFilters(query);
    return readSnapshot(this.db, async (db) => {
      const rows = await db
        .select(selection)
        .from(tipsTable)
        .innerJoin(staffTable, eq(staffTable.id, tipsTable.staffId))
        .innerJoin(restaurantsTable, eq(restaurantsTable.id, tipsTable.restaurantId))
        .where(where)
        .orderBy(desc(tipsTable.createdAt), desc(tipsTable.id))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize);
      const totals = await db.select({ total: count() }).from(tipsTable).where(where);
      return { items: rows.map(toTipListItem), total: totals[0]?.total ?? 0 };
    });
  }
}
