import {
  TIP_AMOUNT_LIMITS,
  TIP_CURRENCY,
} from '../../../../shared/tips/tip-amount-limits.reference.js';
import { PublicCode } from '../public-code.value-object.js';
import { StaffNotFoundError } from '../staff-not-found.error.js';
import type { Staff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface GetStaffByCodeInput {
  readonly publicCode: string;
}
export interface GetStaffByCodeOutput {
  readonly staff: Staff;
  readonly currency: string;
  readonly amount: {
    readonly minCents: number;
    readonly maxCents: number;
    readonly suggestedCents: readonly number[];
  };
}

// An unknown code, a malformed one and an inactive member are indistinguishable to the caller.
export class GetStaffByCodeUseCase {
  constructor(private readonly staff: StaffRepository) {}

  async execute(input: GetStaffByCodeInput): Promise<GetStaffByCodeOutput> {
    if (!PublicCode.isValid(input.publicCode)) throw new StaffNotFoundError();
    const staff = await this.staff.findActiveByPublicCode(input.publicCode);
    if (!staff) throw new StaffNotFoundError();
    return { staff, currency: TIP_CURRENCY, amount: TIP_AMOUNT_LIMITS };
  }
}
