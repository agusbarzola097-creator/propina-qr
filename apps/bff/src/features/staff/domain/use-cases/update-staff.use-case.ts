import type { StaffRepository } from '../repositories/staff.repository.js';
import { toStaffProfile, type StaffProfile } from '../staff.entity.js';

export interface UpdateStaffInput {
  readonly id: string;
  readonly changes: {
    readonly restaurantId?: string;
    readonly displayName?: string;
    readonly avatarUrl?: string | null;
    readonly active?: boolean;
  };
}
export type UpdateStaffOutput = StaffProfile;

export class UpdateStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: UpdateStaffInput): Promise<UpdateStaffOutput> {
    return toStaffProfile(await this.staff.update(input.id, input.changes), this.tipWebPublicUrl);
  }
}
