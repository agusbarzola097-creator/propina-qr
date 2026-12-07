import type { Database } from './core/database/database.js';
import { hasAdminUsers, seedAdminUser } from './features/auth/data/seed-admin.seed.js';
import { seedRestaurants } from './features/restaurants/data/seed-restaurants.seed.js';
import { seedStaff } from './features/staff/data/seed-staff.seed.js';

export interface SeedOptions {
  readonly adminEmail: string;
  readonly adminPassword: string;
}

// Runs once, on an empty database: restaurants before staff because of the foreign key.
// Every insert is ON CONFLICT DO NOTHING, so a second process racing it cannot fail or duplicate.
export async function seedDatabase(db: Database, options: SeedOptions): Promise<boolean> {
  return db.transaction(async (tx) => {
    if (await hasAdminUsers(tx)) return false;
    await seedAdminUser(tx, { email: options.adminEmail, password: options.adminPassword });
    await seedRestaurants(tx);
    await seedStaff(tx);
    return true;
  });
}
