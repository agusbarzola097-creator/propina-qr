import type { Staff, UpdateStaffBody } from '@propina/bff-contract';
import { toStaff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface UpdateStaffInput {
  readonly id: string;
  readonly changes: UpdateStaffBody;
}
export type UpdateStaffOutput = Staff;

export class UpdateStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: UpdateStaffInput): Promise<UpdateStaffOutput> {
    return toStaff(await this.staff.update(input.id, input.changes), this.tipWebPublicUrl);
  }
}
