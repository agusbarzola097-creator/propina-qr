import { describe, expect, it } from 'vitest';
import { buildSummary } from './build-summary.js';
import type { RestaurantTotal, StaffTotal } from './summary.entity.js';

const central = { id: 'r1', name: 'Bar Central' };
const sur = { id: 'r2', name: 'Parrilla del Sur' };
const range = { from: '2026-12-01', to: '2026-12-31' };

const staff = (id: string, displayName: string, active = true) => ({ id, displayName, active });

describe('buildSummary', () => {
  it('sums the restaurant totals and counts, and echoes the period', () => {
    const restaurantTotals: RestaurantTotal[] = [
      { restaurant: central, totalCents: 700_000, approvedCount: 3 },
      { restaurant: sur, totalCents: 200_000, approvedCount: 1 },
    ];
    const summary = buildSummary(range, { restaurantTotals, staffTotals: [], activeStaff: [] });
    expect(summary).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-31',
      currency: 'ARS',
      totalCents: 900_000,
      approvedCount: 4,
    });
  });

  it('is all zeros when nothing was collected', () => {
    const summary = buildSummary(range, {
      restaurantTotals: [{ restaurant: central, totalCents: 0, approvedCount: 0 }],
      staffTotals: [],
      activeStaff: [],
    });
    expect(summary.totalCents).toBe(0);
    expect(summary.approvedCount).toBe(0);
    expect(summary.byRestaurant).toHaveLength(1);
  });

  it('sorts by total descending, then by name', () => {
    const summary = buildSummary(range, {
      restaurantTotals: [
        { restaurant: { id: 'a', name: 'Zeta' }, totalCents: 0, approvedCount: 0 },
        { restaurant: { id: 'b', name: 'Alfa' }, totalCents: 0, approvedCount: 0 },
        { restaurant: { id: 'c', name: 'Medio' }, totalCents: 500, approvedCount: 1 },
      ],
      staffTotals: [],
      activeStaff: [],
    });
    expect(summary.byRestaurant.map((row) => row.restaurant.name)).toEqual([
      'Medio',
      'Alfa',
      'Zeta',
    ]);
  });

  it('adds a zero row for idle active staff only, and keeps inactive staff who collected', () => {
    const paidActive: StaffTotal = {
      staff: staff('s1', 'Ana'),
      restaurant: central,
      totalCents: 500_000,
      approvedCount: 2,
    };
    const paidInactive: StaffTotal = {
      staff: staff('s2', 'Bruno', false),
      restaurant: central,
      totalCents: 100_000,
      approvedCount: 1,
    };
    const summary = buildSummary(range, {
      restaurantTotals: [],
      staffTotals: [paidActive, paidInactive],
      activeStaff: [
        { staff: staff('s1', 'Ana'), restaurant: central },
        { staff: staff('s3', 'Carla'), restaurant: sur },
      ],
    });
    expect(summary.byStaff.map((row) => [row.staff.displayName, row.totalCents])).toEqual([
      ['Ana', 500_000],
      ['Bruno', 100_000],
      ['Carla', 0],
    ]);
    expect(summary.byStaff[2]?.restaurant).toEqual(sur);
  });

  it('keeps one row per restaurant for a member who collected in two', () => {
    const summary = buildSummary(range, {
      restaurantTotals: [],
      staffTotals: [
        { staff: staff('s1', 'Ana'), restaurant: central, totalCents: 300, approvedCount: 1 },
        { staff: staff('s1', 'Ana'), restaurant: sur, totalCents: 200, approvedCount: 1 },
      ],
      activeStaff: [{ staff: staff('s1', 'Ana'), restaurant: sur }],
    });
    expect(summary.byStaff.map((row) => row.restaurant.name)).toEqual([
      'Bar Central',
      'Parrilla del Sur',
    ]);
  });
});
