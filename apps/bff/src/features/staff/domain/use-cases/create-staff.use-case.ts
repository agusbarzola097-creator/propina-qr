import type { StaffRepository } from '../repositories/staff.repository.js';
import { toStaffProfile, type StaffProfile } from '../staff.entity.js';

export interface CreateStaffInput {
  readonly restaurantId: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
}
export type CreateStaffOutput = StaffProfile;

export class CreateStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: CreateStaffInput): Promise<CreateStaffOutput> {
    return toStaffProfile(await this.staff.create(input), this.tipWebPublicUrl);
  }
}
