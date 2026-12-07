import type { RestaurantTotal, StaffTotal } from '../entities/summary.entity.js';

export type ActiveStaffRef = Pick<StaffTotal, 'staff' | 'restaurant'>;

export interface SummaryAggregates {
  /** Every restaurant, with zeros for the ones that collected nothing. */
  readonly restaurantTotals: readonly RestaurantTotal[];
  /** One row per (staff, restaurant) with approved tips in the period, active or not. */
  readonly staffTotals: readonly StaffTotal[];
  /** Every active staff member with their current restaurant, as zero-row candidates. */
  readonly activeStaff: readonly ActiveStaffRef[];
}

export interface SummaryRepository {
  /** Approved tips only, those whose `paidAt` falls on a Buenos Aires day from `from` to `to`, both included. */
  aggregateApproved(range: { from: string; to: string }): Promise<SummaryAggregates>;
}
