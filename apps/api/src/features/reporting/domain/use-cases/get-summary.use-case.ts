import { byNameThenId } from '../../../../shared/text/by-name-then-id.js';
import { DayRange } from '../day-range.value-object.js';
import type { RestaurantTotal, StaffTotal, Summary } from '../entities/summary.entity.js';
import type {
  ActiveStaffRef,
  SummaryAggregates,
  SummaryRepository,
} from '../repositories/summary.repository.js';

export interface GetSummaryInput {
  readonly from: string;
  readonly to: string;
}
export interface GetSummaryOutput {
  readonly summary: Summary;
}

const compareRestaurants = byNameThenId<RestaurantTotal>(
  (row) => row.restaurant.name,
  (row) => row.restaurant.id,
);
const compareStaff = byNameThenId<StaffTotal>(
  (row) => row.staff.displayName,
  (row) => row.staff.id,
);
// One person can have rows in several restaurants; the restaurant breaks that tie.
const compareStaffRestaurants = byNameThenId<StaffTotal>(
  (row) => row.restaurant.name,
  (row) => row.restaurant.id,
);

const byTotalDescending = (a: { totalCents: number }, b: { totalCents: number }) =>
  b.totalCents - a.totalCents;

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

function buildSummary(range: GetSummaryInput, aggregates: SummaryAggregates): Summary {
  const byRestaurant = [...aggregates.restaurantTotals].sort(
    (a, b) => byTotalDescending(a, b) || compareRestaurants(a, b),
  );
  const byStaff = withZeroRowsForIdleStaff(aggregates.staffTotals, aggregates.activeStaff).sort(
    (a, b) => byTotalDescending(a, b) || compareStaff(a, b) || compareStaffRestaurants(a, b),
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

export class GetSummaryUseCase {
  constructor(private readonly summaries: SummaryRepository) {}

  async execute(input: GetSummaryInput): Promise<GetSummaryOutput> {
    DayRange.create(input.from, input.to);
    const aggregates = await this.summaries.aggregateApproved(input);
    return { summary: buildSummary(input, aggregates) };
  }
}
