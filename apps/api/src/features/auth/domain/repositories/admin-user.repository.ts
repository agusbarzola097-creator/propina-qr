import type { AdminUser } from '../admin-user.entity.js';

export interface AdminUserRepository {
  findByEmail(email: string): Promise<AdminUser | null>;
}
