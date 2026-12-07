import type { StaffRepository } from '../repositories/staff.repository.js';
import { toStaffProfile, type StaffProfile } from '../staff.entity.js';

export interface GetStaffInput {
  readonly id: string;
}
export type GetStaffOutput = StaffProfile;

export class GetStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: GetStaffInput): Promise<GetStaffOutput> {
    return toStaffProfile(await this.staff.get(input.id), this.tipWebPublicUrl);
  }
}
