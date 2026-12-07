import { initialsOf } from '../../../shared/staff/initials.js';
import type { ApiPublicStaff, TipRepository } from './tip.repository.js';

export interface GetTipStaffInput {
  readonly publicCode: string;
}

export interface GetTipStaffOutput extends ApiPublicStaff {
  readonly initials: string;
}

export class GetTipStaffUseCase {
  constructor(private readonly tips: TipRepository) {}

  async execute(input: GetTipStaffInput): Promise<GetTipStaffOutput> {
    const staff = await this.tips.getStaffByCode(input.publicCode);
    return { ...staff, initials: initialsOf(staff.displayName) };
  }
}
