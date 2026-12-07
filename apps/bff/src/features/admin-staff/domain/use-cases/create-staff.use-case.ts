import type { CreateStaffBody, Staff } from '@propina/bff-contract';
import { toStaff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export type CreateStaffInput = CreateStaffBody;
export type CreateStaffOutput = Staff;

export class CreateStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: CreateStaffInput): Promise<CreateStaffOutput> {
    return toStaff(await this.staff.create(input), this.tipWebPublicUrl);
  }
}
