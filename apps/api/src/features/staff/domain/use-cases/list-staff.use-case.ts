import { byNameThenId } from '../../../../shared/text/by-name-then-id.js';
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
    const items = await this.staff.list(input);
    return {
      items: [...items].sort(
        byNameThenId(
          (s) => s.displayName,
          (s) => s.id,
        ),
      ),
    };
  }
}
