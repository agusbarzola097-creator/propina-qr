import { adminResponseSchema, type Admin, type LoginBody } from '@propina/bff-contract';
import { bffMutate, bffMutateNoContent } from '@/shared/bff/client';

export async function login(body: LoginBody): Promise<Admin> {
  const { admin } = await bffMutate('POST', '/admin/login', body, adminResponseSchema);
  return admin;
}

export function logout(): Promise<void> {
  return bffMutateNoContent('POST', '/admin/logout');
}
