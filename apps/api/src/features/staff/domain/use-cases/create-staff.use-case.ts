import { PublicCode } from '../public-code.value-object.js';
import type { RestaurantLookup } from '../repositories/restaurant-lookup.repository.js';
import { StaffRestaurantNotFoundError } from '../staff-restaurant-not-found.error.js';
import type { Staff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

const MAX_CODE_ATTEMPTS = 5;

export interface CreateStaffInput {
  readonly restaurantId: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
}
export interface CreateStaffOutput {
  readonly staff: Staff;
}

export class CreateStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly restaurants: RestaurantLookup,
    private readonly generateCode: () => PublicCode = PublicCode.generate,
  ) {}

  async execute(input: CreateStaffInput): Promise<CreateStaffOutput> {
    if (!(await this.restaurants.exists(input.restaurantId))) {
      throw new StaffRestaurantNotFoundError(input.restaurantId);
    }
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const staff = await this.staff.insert({
        restaurantId: input.restaurantId,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl ?? null,
        publicCode: this.generateCode().value,
      });
      if (staff) return { staff };
    }
    throw new Error('Could not generate a free public code');
  }
}
