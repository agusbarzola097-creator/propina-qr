import { and, asc, eq, type SQL } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import { restaurantsTable } from '../../../restaurants/data/restaurant.model.js';
import type { Staff } from '../../domain/staff.entity.js';
import type {
  NewStaff,
  StaffChanges,
  StaffFilter,
  StaffRepository,
} from '../../domain/repositories/staff.repository.js';
import { toStaff } from '../staff.mapper.js';
import { staffTable } from '../staff.model.js';

const selection = {
  id: staffTable.id,
  restaurantId: staffTable.restaurantId,
  restaurantName: restaurantsTable.name,
  displayName: staffTable.displayName,
  avatarUrl: staffTable.avatarUrl,
  publicCode: staffTable.publicCode,
  active: staffTable.active,
  createdAt: staffTable.createdAt,
};

export class PgStaffRepository implements StaffRepository {
  constructor(private readonly db: Database) {}

  async listByName(filter: StaffFilter): Promise<Staff[]> {
    const conditions: SQL[] = [];
    if (filter.restaurantId !== undefined) {
      conditions.push(eq(staffTable.restaurantId, filter.restaurantId));
    }
    if (filter.active !== undefined) conditions.push(eq(staffTable.active, filter.active));
    const rows = await this.selectStaff()
      .where(and(...conditions))
      .orderBy(asc(staffTable.displayName), asc(staffTable.id));
    return rows.map(toStaff);
  }

  findById(id: string): Promise<Staff | null> {
    return this.findOne(eq(staffTable.id, id));
  }

  findActiveByPublicCode(publicCode: string): Promise<Staff | null> {
    return this.findOne(and(eq(staffTable.publicCode, publicCode), eq(staffTable.active, true)));
  }

  async insert(staff: NewStaff): Promise<Staff | null> {
    const [inserted] = await this.db
      .insert(staffTable)
      .values(staff)
      .onConflictDoNothing({ target: staffTable.publicCode })
      .returning({ id: staffTable.id });
    return inserted ? this.findById(inserted.id) : null;
  }

  async update(id: string, changes: StaffChanges): Promise<Staff | null> {
    const [updated] = await this.db
      .update(staffTable)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(staffTable.id, id))
      .returning({ id: staffTable.id });
    return updated ? this.findById(updated.id) : null;
  }

  private selectStaff() {
    return this.db
      .select(selection)
      .from(staffTable)
      .innerJoin(restaurantsTable, eq(restaurantsTable.id, staffTable.restaurantId));
  }

  private async findOne(condition: SQL | undefined): Promise<Staff | null> {
    const [row] = await this.selectStaff().where(condition);
    return row ? toStaff(row) : null;
  }
}
