import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../../seed-database.js';
import { SEED_RESTAURANTS } from '../../../restaurants/domain/seed-restaurants.reference.js';
import { staffTable } from '../../../staff/data/staff.model.js';
import { SEED_STAFF } from '../../../staff/domain/reference/seed-staff.reference.js';
import { insertTip } from '../../testing/tip-fixtures.test-support.js';
import { PgTipListingRepository } from './pg-tip-listing.repository.js';

const [central, sur] = SEED_RESTAURANTS;
const [ana, bruno, carla] = SEED_STAFF;
if (!central || !sur || !ana || !bruno || !carla) throw new Error('seed data is missing');

const base = { page: 1, pageSize: 100 };

describe('PgTipListingRepository', () => {
  let database: TestDatabase;
  let tips: PgTipListingRepository;

  beforeAll(async () => {
    database = await createTestDatabase();
    tips = new PgTipListingRepository(database.db);
  });
  beforeEach(async () => {
    await database.reset();
    await seedDatabase(database.db, { adminEmail: 'a@example.com', adminPassword: 'x' });
  });
  afterAll(() => database.close());

  const ids = async (query: Partial<Parameters<typeof tips.list>[0]>) =>
    (await tips.list({ ...base, ...query })).items.map((item) => item.id);

  it('returns the item shape with staff and restaurant names, newest first', async () => {
    const older = await insertTip(database.db, {
      staffId: ana.id,
      restaurantId: central.id,
      createdAt: '2026-12-01T15:00:00Z',
      status: 'pending',
      message: 'hola',
    });
    const newer = await insertTip(database.db, {
      staffId: carla.id,
      restaurantId: sur.id,
      createdAt: '2026-12-02T15:00:00Z',
      paidAt: '2026-12-02T15:04:05Z',
    });

    const page = await tips.list(base);
    expect(page.total).toBe(2);
    expect(page.items.map((item) => item.id)).toEqual([newer, older]);
    expect(page.items[0]).toMatchObject({
      status: 'approved',
      amountCents: 100_000,
      currency: 'ARS',
      message: null,
      payerName: null,
      providerPaymentId: null,
      staff: { id: carla.id, displayName: 'Carla Díaz' },
      restaurant: { id: sur.id, name: 'Parrilla del Sur' },
      paidAt: new Date('2026-12-02T15:04:05Z'),
    });
    expect(page.items[1]).toMatchObject({ status: 'pending', message: 'hola', paidAt: null });
  });

  it('breaks createdAt ties by id descending', async () => {
    const first = await insertTip(database.db, {
      staffId: ana.id,
      restaurantId: central.id,
      createdAt: '2026-12-01T15:00:00Z',
    });
    const second = await insertTip(database.db, {
      staffId: ana.id,
      restaurantId: central.id,
      createdAt: '2026-12-01T15:00:00Z',
    });
    expect(await ids({})).toEqual([first, second].sort().reverse());
  });

  it('paginates with a total, and an out-of-range page is empty', async () => {
    for (let day = 1; day <= 25; day += 1) {
      await insertTip(database.db, {
        staffId: ana.id,
        restaurantId: central.id,
        createdAt: `2026-11-${String(day).padStart(2, '0')}T15:00:00Z`,
      });
    }
    const page1 = await tips.list({ page: 1, pageSize: 10 });
    const page3 = await tips.list({ page: 3, pageSize: 10 });
    const page4 = await tips.list({ page: 4, pageSize: 10 });
    expect([page1.items.length, page3.items.length, page4.items.length]).toEqual([10, 5, 0]);
    expect([page1.total, page3.total, page4.total]).toEqual([25, 25, 25]);
    expect(page1.items[0]?.createdAt).toEqual(new Date('2026-11-25T15:00:00Z'));
    expect(page3.items.at(-1)?.createdAt).toEqual(new Date('2026-11-01T15:00:00Z'));
  });

  it('filters by status, staff and restaurant, alone and combined', async () => {
    const a = await insertTip(database.db, {
      staffId: ana.id,
      restaurantId: central.id,
      createdAt: '2026-12-01T15:00:00Z',
    });
    const b = await insertTip(database.db, {
      staffId: bruno.id,
      restaurantId: central.id,
      createdAt: '2026-12-02T15:00:00Z',
      status: 'rejected',
    });
    const c = await insertTip(database.db, {
      staffId: carla.id,
      restaurantId: sur.id,
      createdAt: '2026-12-03T15:00:00Z',
      status: 'expired',
    });

    expect(await ids({ status: 'rejected' })).toEqual([b]);
    expect(await ids({ staffId: carla.id })).toEqual([c]);
    expect(await ids({ restaurantId: central.id })).toEqual([b, a]);
    expect(await ids({ restaurantId: central.id, status: 'approved' })).toEqual([a]);
    expect(await ids({ restaurantId: sur.id, staffId: ana.id })).toEqual([]);
  });

  it('keeps the restaurant the tip was made at when the person later moves', async () => {
    const tip = await insertTip(database.db, {
      staffId: ana.id,
      restaurantId: central.id,
      createdAt: '2026-12-01T15:00:00Z',
    });
    await database.db
      .update(staffTable)
      .set({ restaurantId: sur.id })
      .where(eq(staffTable.id, ana.id));

    const [item] = (await tips.list(base)).items;
    expect(item).toMatchObject({ id: tip, restaurant: { id: central.id } });
    expect(await ids({ restaurantId: central.id })).toEqual([tip]);
    expect(await ids({ restaurantId: sur.id })).toEqual([]);
  });

  describe('date filters, in Buenos Aires days (UTC-3), both ends included', () => {
    const at = (createdAt: string) =>
      insertTip(database.db, {
        staffId: ana.id,
        restaurantId: central.id,
        createdAt,
        status: 'pending',
      });

    it('puts the day boundary at 03:00 UTC', async () => {
      const lastOfNov30 = await at('2026-12-01T02:59:59Z');
      const firstOfDec1 = await at('2026-12-01T03:00:00Z');
      const lastOfDec31 = await at('2027-01-01T02:59:59Z');
      const firstOfJan1 = await at('2027-01-01T03:00:00Z');

      expect(await ids({ from: '2026-12-01' })).toEqual([firstOfJan1, lastOfDec31, firstOfDec1]);
      expect(await ids({ to: '2026-11-30' })).toEqual([lastOfNov30]);
      expect(await ids({ from: '2026-12-01', to: '2026-12-31' })).toEqual([
        lastOfDec31,
        firstOfDec1,
      ]);
      expect(await ids({ from: '2026-12-31', to: '2026-12-31' })).toEqual([lastOfDec31]);
    });

    it('treats a late-evening Buenos Aires instant as that evening day, not the UTC one', async () => {
      const lateEvening = await at('2026-12-08T01:30:00Z'); // 22:30 on the 7th in Buenos Aires
      expect(await ids({ from: '2026-12-07', to: '2026-12-07' })).toEqual([lateEvening]);
      expect(await ids({ from: '2026-12-08', to: '2026-12-08' })).toEqual([]);
    });
  });
});
