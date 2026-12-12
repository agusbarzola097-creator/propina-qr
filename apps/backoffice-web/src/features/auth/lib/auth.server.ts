import { adminResponseSchema, type Admin } from '@propina/bff-contract';
import { bffGet } from '@/shared/bff/server';

/** The signed-in admin; an expired session redirects to the login (see `bffGet`). */
export async function getAdmin(): Promise<Admin> {
  const { admin } = await bffGet('/admin/me', adminResponseSchema);
  return admin;
}
