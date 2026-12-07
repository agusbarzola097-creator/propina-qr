import { PublicCode } from '../public-code.value-object.js';
import { StaffNotFoundError } from '../staff-errors.js';
import type { Staff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface GetStaffByCodeInput {
  readonly publicCode: string;
}
export interface GetStaffByCodeOutput {
  readonly staff: Staff;
}

// An unknown code, a malformed one and an inactive member are indistinguishable to the caller.
export class GetStaffByCodeUseCase {
  constructor(private readonly staff: StaffRepository) {}

  async execute(input: GetStaffByCodeInput): Promise<GetStaffByCodeOutput> {
    if (!PublicCode.isValid(input.publicCode)) throw new StaffNotFoundError();
    const staff = await this.staff.findActiveByPublicCode(input.publicCode);
    if (!staff) throw new StaffNotFoundError();
    return { staff };
  }
}
