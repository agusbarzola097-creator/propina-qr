import { and, asc, eq, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import { restaurantsTable } from '../../../restaurants/data/restaurant.model.js';
import { staffTable } from '../../../staff/data/staff.model.js';
import { tipsTable } from '../../../tips/data/models/tip.model.js';
import type { SummaryAggregates } from '../../domain/entities/build-summary.js';
import type { SummaryRepository } from '../../domain/repositories/summary.repository.js';
import { fromDayCondition, toDayCondition } from '../buenos-aires-days.sql.js';

// sum() over integer yields bigint, which node-postgres returns as a string.
const totalCents = sql`coalesce(sum(${tipsTable.amountCents}), 0)`.mapWith(Number);
const approvedCount = sql`count(${tipsTable.id})`.mapWith(Number);

function approvedPaidInPeriod(range: { from: string; to: string }): SQL {
  return and(
    eq(tipsTable.status, 'approved'),
    fromDayCondition(tipsTable.paidAt, range.from),
    toDayCondition(tipsTable.paidAt, range.to),
  ) as SQL;
}

export class PgSummaryRepository implements SummaryRepository {
  constructor(private readonly db: Database) {}

  // Served by tips_approved_paid_at_idx (partial, status = 'approved').
  async aggregateApproved(range: { from: string; to: string }): Promise<SummaryAggregates> {
    const [restaurantRows, staffRows, activeRows] = await Promise.all([
      this.restaurantTotals(range),
      this.staffTotals(range),
      this.activeStaff(),
    ]);
    return {
      restaurantTotals: restaurantRows.map((row) => ({
        restaurant: { id: row.id, name: row.name },
        totalCents: row.totalCents,
        approvedCount: row.approvedCount,
      })),
      staffTotals: staffRows.map((row) => ({
        staff: { id: row.staffId, displayName: row.displayName, active: row.active },
        restaurant: { id: row.restaurantId, name: row.restaurantName },
        totalCents: row.totalCents,
        approvedCount: row.approvedCount,
      })),
      activeStaff: activeRows.map((row) => ({
        staff: { id: row.staffId, displayName: row.displayName, active: true },
        restaurant: { id: row.restaurantId, name: row.restaurantName },
      })),
    };
  }

  private restaurantTotals(range: { from: string; to: string }) {
    return this.db
      .select({
        id: restaurantsTable.id,
        name: restaurantsTable.name,
        totalCents,
        approvedCount,
      })
      .from(restaurantsTable)
      .leftJoin(
        tipsTable,
        and(eq(tipsTable.restaurantId, restaurantsTable.id), approvedPaidInPeriod(range)),
      )
      .groupBy(restaurantsTable.id, restaurantsTable.name);
  }

  private staffTotals(range: { from: string; to: string }) {
    return this.db
      .select({
        staffId: staffTable.id,
        displayName: staffTable.displayName,
        active: staffTable.active,
        restaurantId: restaurantsTable.id,
        restaurantName: restaurantsTable.name,
        totalCents,
        approvedCount,
      })
      .from(tipsTable)
      .innerJoin(staffTable, eq(staffTable.id, tipsTable.staffId))
      .innerJoin(restaurantsTable, eq(restaurantsTable.id, tipsTable.restaurantId))
      .where(approvedPaidInPeriod(range))
      .groupBy(
        staffTable.id,
        staffTable.displayName,
        staffTable.active,
        restaurantsTable.id,
        restaurantsTable.name,
      );
  }

  private activeStaff() {
    return this.db
      .select({
        staffId: staffTable.id,
        displayName: staffTable.displayName,
        restaurantId: restaurantsTable.id,
        restaurantName: restaurantsTable.name,
      })
      .from(staffTable)
      .innerJoin(restaurantsTable, eq(restaurantsTable.id, staffTable.restaurantId))
      .where(eq(staffTable.active, true))
      .orderBy(asc(staffTable.displayName));
  }
}
