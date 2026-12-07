import type { StaffRepository } from '../repositories/staff.repository.js';
import { toStaffProfile, type StaffProfile } from '../staff.entity.js';

export interface ListStaffInput {
  readonly restaurantId?: string;
  readonly active?: boolean;
}
export interface ListStaffOutput {
  readonly items: readonly StaffProfile[];
}

export class ListStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: ListStaffInput): Promise<ListStaffOutput> {
    const items = await this.staff.list(input);
    return { items: items.map((item) => toStaffProfile(item, this.tipWebPublicUrl)) };
  }
}
