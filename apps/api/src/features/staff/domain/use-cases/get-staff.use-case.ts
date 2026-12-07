import { StaffNotFoundError } from '../staff-not-found.error.js';
import type { Staff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface GetStaffInput {
  readonly id: string;
}
export interface GetStaffOutput {
  readonly staff: Staff;
}

export class GetStaffUseCase {
  constructor(private readonly staff: StaffRepository) {}

  async execute(input: GetStaffInput): Promise<GetStaffOutput> {
    const staff = await this.staff.findById(input.id);
    if (!staff) throw new StaffNotFoundError();
    return { staff };
  }
}
