import {
  staffSchema,
  type CreateStaffBody,
  type Staff,
  type UpdateStaffBody,
} from '@propina/bff-contract';
import { bffMutate } from '@/shared/bff/client';

export function createStaff(body: CreateStaffBody): Promise<Staff> {
  return bffMutate('POST', '/admin/staff', body, staffSchema);
}

export function updateStaff(id: string, body: UpdateStaffBody): Promise<Staff> {
  return bffMutate('PATCH', `/admin/staff/${encodeURIComponent(id)}`, body, staffSchema);
}
