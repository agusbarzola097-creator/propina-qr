import type { Staff } from '@propina/bff-contract';
import { toStaff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface GetStaffInput {
  readonly id: string;
}
export type GetStaffOutput = Staff;

export class GetStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: GetStaffInput): Promise<GetStaffOutput> {
    return toStaff(await this.staff.get(input.id), this.tipWebPublicUrl);
  }
}
