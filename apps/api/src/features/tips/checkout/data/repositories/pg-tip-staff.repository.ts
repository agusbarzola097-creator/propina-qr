import { and, eq } from 'drizzle-orm';
import type { Database } from '../../../../../core/database/database.js';
import { restaurantsTable } from '../../../../restaurants/data/restaurant.model.js';
import { staffTable } from '../../../../staff/data/staff.model.js';
import type {
  TipStaff,
  TipStaffRepository,
} from '../../domain/repositories/tip-staff.repository.js';

// A read-only join over staff's and restaurants' tables, which their readmes expose for this.
export class PgTipStaffRepository implements TipStaffRepository {
  constructor(private readonly db: Database) {}

  async findActiveByPublicCode(publicCode: string): Promise<TipStaff | null> {
    const [row] = await this.db
      .select({
        id: staffTable.id,
        displayName: staffTable.displayName,
        restaurantId: staffTable.restaurantId,
        restaurantName: restaurantsTable.name,
      })
      .from(staffTable)
      .innerJoin(restaurantsTable, eq(restaurantsTable.id, staffTable.restaurantId))
      .where(and(eq(staffTable.publicCode, publicCode), eq(staffTable.active, true)));
    return row ?? null;
  }
}
