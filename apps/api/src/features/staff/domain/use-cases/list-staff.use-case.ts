import type { Staff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface ListStaffInput {
  readonly restaurantId?: string;
  readonly active?: boolean;
}
export interface ListStaffOutput {
  readonly items: readonly Staff[];
}

export class ListStaffUseCase {
  constructor(private readonly staff: StaffRepository) {}

  async execute(input: ListStaffInput): Promise<ListStaffOutput> {
    return { items: await this.staff.listByName(input) };
  }
}
