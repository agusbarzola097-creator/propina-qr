import type { Staff } from '../domain/staff.entity.js';

export interface StaffRow {
  readonly id: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly publicCode: string;
  readonly active: boolean;
  readonly createdAt: Date;
}

export function toStaff(row: StaffRow): Staff {
  return {
    id: row.id,
    restaurant: { id: row.restaurantId, name: row.restaurantName },
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    publicCode: row.publicCode,
    active: row.active,
    createdAt: row.createdAt,
  };
}
