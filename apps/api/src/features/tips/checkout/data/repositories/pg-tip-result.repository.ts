import { eq } from 'drizzle-orm';
import type { Database } from '../../../../../core/database/database.js';
import { restaurantsTable } from '../../../../restaurants/data/restaurant.model.js';
import { staffTable } from '../../../../staff/data/staff.model.js';
import { tipsTable } from '../../../data/models/tip.model.js';
import type { TipStatus } from '../../../domain/tip.entity.js';
import type {
  TipResult,
  TipResultRepository,
} from '../../domain/repositories/tip-result.repository.js';

export class PgTipResultRepository implements TipResultRepository {
  constructor(private readonly db: Database) {}

  async findResultById(tipId: string): Promise<TipResult | null> {
    const [row] = await this.db
      .select({
        id: tipsTable.id,
        status: tipsTable.status,
        amountCents: tipsTable.amountCents,
        currency: tipsTable.currency,
        paidAt: tipsTable.paidAt,
        staffDisplayName: staffTable.displayName,
        staffPublicCode: staffTable.publicCode,
        restaurantName: restaurantsTable.name,
      })
      .from(tipsTable)
      .innerJoin(staffTable, eq(staffTable.id, tipsTable.staffId))
      .innerJoin(restaurantsTable, eq(restaurantsTable.id, tipsTable.restaurantId))
      .where(eq(tipsTable.id, tipId));
    return row ? { ...row, status: row.status as TipStatus } : null;
  }
}
