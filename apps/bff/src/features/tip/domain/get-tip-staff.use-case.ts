import type { PublicStaff } from '@propina/bff-contract';
import { initialsOf } from '../../../shared/staff/initials.js';
import type { TipRepository } from './tip.repository.js';

export interface GetTipStaffInput {
  readonly publicCode: string;
}

export type GetTipStaffOutput = PublicStaff;

export class GetTipStaffUseCase {
  constructor(private readonly tips: TipRepository) {}

  async execute(input: GetTipStaffInput): Promise<GetTipStaffOutput> {
    const staff = await this.tips.getStaffByCode(input.publicCode);
    return { ...staff, initials: initialsOf(staff.displayName) };
  }
}
