import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase, type TestDatabase } from './pglite-test-database.test-support.js';

describe('api migrations', () => {
  let database: TestDatabase;

  beforeAll(async () => {
    database = await createTestDatabase();
  });
  afterAll(() => database.close());

  const rows = async (query: ReturnType<typeof sql>) =>
    ((await database.db.execute(query)) as unknown as { rows: Record<string, unknown>[] }).rows;

  it('create the five api tables', async () => {
    const tables = await rows(
      sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`,
    );
    expect(tables.map((row) => row.table_name)).toEqual([
      'admin_users',
      'payment_events',
      'restaurants',
      'staff',
      'tips',
    ]);
  });

  it('create the partial indexes the summary and reconciliation rely on', async () => {
    const indexes = await rows(
      sql`SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'tips' AND indexdef LIKE '%WHERE%'`,
    );
    expect(indexes.map((row) => row.indexname).sort()).toEqual([
      'tips_approved_paid_at_idx',
      'tips_pending_created_at_idx',
    ]);
  });

  it('enforce the tips CHECK constraints', async () => {
    await database.db.execute(
      sql`INSERT INTO restaurants (id, name, address) VALUES ('00000000-0000-4000-8000-000000000001', 'r', 'a')`,
    );
    await database.db.execute(
      sql`INSERT INTO staff (id, restaurant_id, display_name, public_code) VALUES ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 's', 'AAAAAAAAAA')`,
    );
    const insert = (amount: number, status: string, paidAt: string, key: string) =>
      database.db
        .execute(sql`INSERT INTO tips (staff_id, restaurant_id, amount_cents, currency, status, paid_at, idempotency_key, request_fingerprint)
        VALUES ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', ${amount}, 'ARS', ${status}, ${paidAt}::timestamptz, ${key}, 'f')`);

    await expect(insert(0, 'pending', null as unknown as string, 'k1')).rejects.toThrow();
    await expect(insert(100, 'bogus', null as unknown as string, 'k2')).rejects.toThrow();
    await expect(insert(100, 'approved', null as unknown as string, 'k3')).rejects.toThrow();
    await expect(insert(100, 'pending', '2026-12-01T00:00:00Z', 'k4')).rejects.toThrow();
    await expect(insert(100, 'approved', '2026-12-01T00:00:00Z', 'k5')).resolves.toBeDefined();
    await expect(insert(100, 'approved', '2026-12-01T00:00:00Z', 'k5')).rejects.toThrow();
  });
});
