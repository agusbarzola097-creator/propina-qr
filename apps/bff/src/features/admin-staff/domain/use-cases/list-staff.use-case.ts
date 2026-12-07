import type { ListStaffQuery, Staff } from '@propina/bff-contract';
import { toStaff } from '../staff.entity.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export type ListStaffInput = ListStaffQuery;
export interface ListStaffOutput {
  readonly items: Staff[];
}

export class ListStaffUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: ListStaffInput): Promise<ListStaffOutput> {
    const items = await this.staff.list(input);
    return { items: items.map((item) => toStaff(item, this.tipWebPublicUrl)) };
  }
}
