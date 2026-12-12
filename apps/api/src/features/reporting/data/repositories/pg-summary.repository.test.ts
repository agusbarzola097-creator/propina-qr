import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../../seed-database.js';
import { SEED_RESTAURANTS } from '../../../restaurants/domain/seed-restaurants.reference.js';
import { staffTable } from '../../../staff/data/staff.model.js';
import { SEED_STAFF } from '../../../staff/domain/seed-staff.reference.js';
import { GetSummaryUseCase } from '../../domain/use-cases/get-summary.use-case.js';
import { insertTip } from '../../testing/tip-fixtures.test-support.js';
import { PgSummaryRepository } from './pg-summary.repository.js';

const [central, sur] = SEED_RESTAURANTS;
const [ana, bruno, carla, diego] = SEED_STAFF;
if (!central || !sur || !ana || !bruno || !carla || !diego) throw new Error('seed data is missing');

const december = { from: '2026-12-01', to: '2026-12-31' };

describe('PgSummaryRepository', () => {
  let database: TestDatabase;
  let summaries: PgSummaryRepository;

  beforeAll(async () => {
    database = await createTestDatabase();
    summaries = new PgSummaryRepository(database.db);
  });
  beforeEach(async () => {
    await database.reset();
    await seedDatabase(database.db, { adminEmail: 'a@example.com', adminPassword: 'x' });
  });
  afterAll(() => database.close());

  const tip = (
    staff: { id: string },
    restaurant: { id: string },
    createdAt: string,
    extra: Partial<Parameters<typeof insertTip>[1]> = {},
  ) =>
    insertTip(database.db, { staffId: staff.id, restaurantId: restaurant.id, createdAt, ...extra });

  const summary = async (range = december) =>
    (await new GetSummaryUseCase(summaries).execute(range)).summary;

  it('is all zeros, with every restaurant and every active person, when there are no tips', async () => {
    const result = await summary();
    expect(result).toMatchObject({ totalCents: 0, approvedCount: 0 });
    expect(result.byRestaurant).toHaveLength(2);
    expect(result.byStaff).toHaveLength(4);
    expect(result.byStaff.every((row) => row.totalCents === 0)).toBe(true);
  });

  it('counts only approved tips, by paidAt, whatever the other states and dates', async () => {
    await tip(ana, central, '2026-12-05T15:00:00Z', { amountCents: 200_000 });
    await tip(ana, central, '2026-12-06T15:00:00Z', { amountCents: 300_000 });
    await tip(carla, sur, '2026-12-07T15:00:00Z', { amountCents: 100_000 });
    await tip(ana, central, '2026-12-08T15:00:00Z', { status: 'pending', amountCents: 999_999 });
    await tip(ana, central, '2026-12-08T15:00:00Z', { status: 'rejected', amountCents: 999_999 });
    await tip(ana, central, '2026-12-08T15:00:00Z', { status: 'expired', amountCents: 999_999 });
    await tip(ana, central, '2026-10-01T15:00:00Z', { amountCents: 999_999 });

    const result = await summary();
    expect(result).toMatchObject({ totalCents: 600_000, approvedCount: 3 });
    expect(
      result.byRestaurant.map((r) => [r.restaurant.name, r.totalCents, r.approvedCount]),
    ).toEqual([
      ['Bar Central', 500_000, 2],
      ['Parrilla del Sur', 100_000, 1],
    ]);
    expect(result.byStaff.map((r) => [r.staff.displayName, r.totalCents])).toEqual([
      ['Ana Pérez', 500_000],
      ['Carla Díaz', 100_000],
      ['Bruno Gómez', 0],
      ['Diego Romero', 0],
    ]);
  });

  it('uses paidAt rather than createdAt to place a tip in the period', async () => {
    await tip(ana, central, '2026-11-30T20:00:00Z', {
      paidAt: '2026-12-01T12:00:00Z',
      amountCents: 150_000,
    });
    await tip(ana, central, '2026-12-31T20:00:00Z', {
      paidAt: '2027-01-02T12:00:00Z',
      amountCents: 250_000,
    });
    expect((await summary()).totalCents).toBe(150_000);
  });

  it('includes both end days in Buenos Aires time', async () => {
    await tip(ana, central, '2026-12-01T02:59:59Z', { amountCents: 1_000 });
    await tip(ana, central, '2026-12-01T03:00:00Z', { amountCents: 2_000 });
    await tip(ana, central, '2027-01-01T02:59:59Z', { amountCents: 4_000 });
    await tip(ana, central, '2027-01-01T03:00:00Z', { amountCents: 8_000 });
    expect((await summary()).totalCents).toBe(6_000);
    expect((await summary({ from: '2026-12-31', to: '2026-12-31' })).totalCents).toBe(4_000);
  });

  it('keeps an inactive person who collected, drops one who did not, and totals stay exact in bigint range', async () => {
    await tip(bruno, central, '2026-12-05T15:00:00Z', { amountCents: 2_000_000_000 });
    await tip(bruno, central, '2026-12-06T15:00:00Z', { amountCents: 2_000_000_000 });
    await database.db.update(staffTable).set({ active: false }).where(eq(staffTable.id, bruno.id));
    await database.db.update(staffTable).set({ active: false }).where(eq(staffTable.id, diego.id));

    const result = await summary();
    expect(result.totalCents).toBe(4_000_000_000);
    const names = result.byStaff.map((row) => row.staff.displayName);
    expect(names).toEqual(['Bruno Gómez', 'Ana Pérez', 'Carla Díaz']);
    expect(result.byStaff[0]?.staff.active).toBe(false);
  });

  it('shows one row per restaurant for a person who collected in two, and attributes tips to the restaurant of the tip', async () => {
    await tip(ana, central, '2026-12-05T15:00:00Z', { amountCents: 300_000 });
    await database.db
      .update(staffTable)
      .set({ restaurantId: sur.id })
      .where(eq(staffTable.id, ana.id));
    await tip(ana, sur, '2026-12-06T15:00:00Z', { amountCents: 200_000 });

    const result = await summary();
    const anaRows = result.byStaff.filter((row) => row.staff.id === ana.id);
    expect(anaRows.map((row) => [row.restaurant.name, row.totalCents])).toEqual([
      ['Bar Central', 300_000],
      ['Parrilla del Sur', 200_000],
    ]);
    expect(result.byRestaurant.map((row) => [row.restaurant.name, row.totalCents])).toEqual([
      ['Bar Central', 300_000],
      ['Parrilla del Sur', 200_000],
    ]);
  });

  it('shows an idle active person under their current restaurant', async () => {
    await database.db
      .update(staffTable)
      .set({ restaurantId: sur.id })
      .where(eq(staffTable.id, bruno.id));
    const row = (await summary()).byStaff.find((r) => r.staff.id === bruno.id);
    expect(row).toMatchObject({ restaurant: { id: sur.id }, totalCents: 0, approvedCount: 0 });
  });
});
