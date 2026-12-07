import type { Staff } from '../staff.entity.js';

export interface StaffFilter {
  readonly restaurantId?: string;
  readonly active?: boolean;
}

export interface NewStaff {
  readonly restaurantId: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly publicCode: string;
}

export interface StaffChanges {
  readonly restaurantId?: string;
  readonly displayName?: string;
  readonly avatarUrl?: string | null;
  readonly active?: boolean;
}

export interface StaffRepository {
  listByName(filter: StaffFilter): Promise<Staff[]>;
  findById(id: string): Promise<Staff | null>;
  findActiveByPublicCode(publicCode: string): Promise<Staff | null>;
  /** Resolves null, without inserting, when the public code is already taken. */
  insert(staff: NewStaff): Promise<Staff | null>;
  update(id: string, changes: StaffChanges): Promise<Staff | null>;
}
