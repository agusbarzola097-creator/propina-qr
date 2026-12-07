import { verify } from '@node-rs/argon2';
import { count } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from './core/database/pglite-test-database.test-support.js';
import { adminUsersTable } from './features/auth/data/admin-user.model.js';
import { restaurantsTable } from './features/restaurants/data/restaurant.model.js';
import { staffTable } from './features/staff/data/staff.model.js';
import { seedDatabase } from './seed-database.js';

const options = { adminEmail: ' Admin@Example.com ', adminPassword: 'seed-password' };

describe('seedDatabase', () => {
  let database: TestDatabase;

  beforeAll(async () => {
    database = await createTestDatabase();
  });
  beforeEach(() => database.reset());
  afterAll(() => database.close());

  const totals = async () => {
    const one = async (
      table: typeof adminUsersTable | typeof restaurantsTable | typeof staffTable,
    ) => (await database.db.select({ n: count() }).from(table))[0]?.n;
    return {
      admins: await one(adminUsersTable),
      restaurants: await one(restaurantsTable),
      staff: await one(staffTable),
    };
  };

  it('loads one admin, two restaurants and four active people with fixed public codes', async () => {
    expect(await seedDatabase(database.db, options)).toBe(true);
    expect(await totals()).toEqual({ admins: 1, restaurants: 2, staff: 4 });

    const [admin] = await database.db.select().from(adminUsersTable);
    expect(admin?.email).toBe('admin@example.com');
    expect(admin?.role).toBe('admin');
    expect(admin?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verify(admin?.passwordHash ?? '', 'seed-password')).toBe(true);

    const staff = await database.db.select().from(staffTable);
    expect(staff.map((s) => s.publicCode).sort()).toEqual([
      '7KQ2M9XH4P',
      'G8C4X6NB0F',
      'MZ3H8V1D6R',
      'P5W9E2KT7A',
    ]);
    expect(staff.every((s) => s.active)).toBe(true);
  });

  it('is idempotent: a second run changes nothing', async () => {
    await seedDatabase(database.db, options);
    expect(await seedDatabase(database.db, options)).toBe(false);
    expect(await totals()).toEqual({ admins: 1, restaurants: 2, staff: 4 });
  });

  it('does not reseed once an admin exists, even if the demo data was edited', async () => {
    await seedDatabase(database.db, options);
    await database.db.delete(staffTable);
    expect(await seedDatabase(database.db, options)).toBe(false);
    expect((await totals()).staff).toBe(0);
  });
});
