import type { Staff } from '../staff.entity.js';

export interface StaffFilter {
  readonly restaurantId?: string;
  readonly active?: boolean;
}

export interface NewStaff {
  readonly restaurantId: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
}

export interface StaffChanges {
  readonly restaurantId?: string;
  readonly displayName?: string;
  readonly avatarUrl?: string | null;
  readonly active?: boolean;
}

export interface StaffRepository {
  list(filter: StaffFilter): Promise<Staff[]>;
  get(id: string): Promise<Staff>;
  create(staff: NewStaff): Promise<Staff>;
  update(id: string, changes: StaffChanges): Promise<Staff>;
}
