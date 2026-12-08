import { staffListSchema, staffSchema, type Staff } from '@propina/bff-contract';
import { bffGet } from '@/shared/bff/server';

interface StaffListQuery {
  readonly restaurantId?: string;
  readonly active?: boolean;
}

export async function listStaff(query: StaffListQuery = {}): Promise<Staff[]> {
  const { items } = await bffGet('/admin/staff', staffListSchema, {
    restaurantId: query.restaurantId,
    active: query.active === undefined ? undefined : String(query.active),
  });
  return items;
}

export function getStaff(id: string): Promise<Staff> {
  return bffGet(`/admin/staff/${encodeURIComponent(id)}`, staffSchema);
}
