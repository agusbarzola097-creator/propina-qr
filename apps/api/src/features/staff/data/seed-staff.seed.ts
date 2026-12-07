import type { Database } from '../../../core/database/database.js';
import { SEED_STAFF } from '../domain/reference/seed-staff.reference.js';
import { staffTable } from './staff.model.js';

export async function seedStaff(db: Database): Promise<void> {
  await db
    .insert(staffTable)
    .values([...SEED_STAFF])
    .onConflictDoNothing();
}
