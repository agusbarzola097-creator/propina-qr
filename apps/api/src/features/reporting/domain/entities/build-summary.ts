import type { RestaurantTotal, StaffTotal, Summary } from './summary.entity.js';

export type ActiveStaffRef = Pick<StaffTotal, 'staff' | 'restaurant'>;

export interface SummaryAggregates {
  /** Every restaurant, with zeros for the ones that collected nothing. */
  readonly restaurantTotals: readonly RestaurantTotal[];
  /** One row per (staff, restaurant) with approved tips in the period, active or not. */
  readonly staffTotals: readonly StaffTotal[];
  /** Every active staff member with their current restaurant, as zero-row candidates. */
  readonly activeStaff: readonly ActiveStaffRef[];
}

const NAME_LOCALE = 'es';

function compareRows(
  a: { totalCents: number; name: string; id: string },
  b: { totalCents: number; name: string; id: string },
): number {
  return (
    b.totalCents - a.totalCents ||
    a.name.localeCompare(b.name, NAME_LOCALE) ||
    a.id.localeCompare(b.id)
  );
}

function withZeroRowsForIdleStaff(
  staffTotals: readonly StaffTotal[],
  activeStaff: readonly ActiveStaffRef[],
): StaffTotal[] {
  const paidStaffIds = new Set(staffTotals.map((row) => row.staff.id));
  const idle = activeStaff
    .filter((ref) => !paidStaffIds.has(ref.staff.id))
    .map((ref): StaffTotal => ({ ...ref, totalCents: 0, approvedCount: 0 }));
  return [...staffTotals, ...idle];
}

export function buildSummary(
  range: { readonly from: string; readonly to: string },
  aggregates: SummaryAggregates,
): Summary {
  const byRestaurant = [...aggregates.restaurantTotals].sort((a, b) =>
    compareRows(
      { ...a, name: a.restaurant.name, id: a.restaurant.id },
      { ...b, name: b.restaurant.name, id: b.restaurant.id },
    ),
  );
  const byStaff = withZeroRowsForIdleStaff(aggregates.staffTotals, aggregates.activeStaff).sort(
    (a, b) =>
      compareRows(
        { ...a, name: a.staff.displayName, id: a.staff.id },
        { ...b, name: b.staff.displayName, id: b.staff.id },
      ),
  );
  return {
    from: range.from,
    to: range.to,
    currency: 'ARS',
    totalCents: byRestaurant.reduce((sum, row) => sum + row.totalCents, 0),
    approvedCount: byRestaurant.reduce((sum, row) => sum + row.approvedCount, 0),
    byRestaurant,
    byStaff,
  };
}
