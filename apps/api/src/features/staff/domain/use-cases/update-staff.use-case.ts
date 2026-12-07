import type { RestaurantLookup } from '../repositories/restaurant-lookup.repository.js';
import { StaffNotFoundError } from '../staff-not-found.error.js';
import { StaffRestaurantNotFoundError } from '../staff-restaurant-not-found.error.js';
import type { Staff } from '../staff.entity.js';
import type { StaffChanges, StaffRepository } from '../repositories/staff.repository.js';

export interface UpdateStaffInput extends StaffChanges {
  readonly id: string;
}
export interface UpdateStaffOutput {
  readonly staff: Staff;
}

// Deactivating is an update of `active`; the public code never changes.
export class UpdateStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly restaurants: RestaurantLookup,
  ) {}

  async execute(input: UpdateStaffInput): Promise<UpdateStaffOutput> {
    const { id, ...changes } = input;
    if (
      changes.restaurantId !== undefined &&
      !(await this.restaurants.exists(changes.restaurantId))
    ) {
      throw new StaffRestaurantNotFoundError(changes.restaurantId);
    }
    const staff = await this.staff.update(id, changes);
    if (!staff) throw new StaffNotFoundError();
    return { staff };
  }
}
