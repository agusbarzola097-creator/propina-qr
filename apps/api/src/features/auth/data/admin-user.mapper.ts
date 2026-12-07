import type { AdminUser } from '../domain/admin-user.entity.js';
import type { adminUsersTable } from './admin-user.model.js';

type AdminUserRow = typeof adminUsersTable.$inferSelect;

export function toAdminUser(row: AdminUserRow): AdminUser {
  return { id: row.id, email: row.email, role: 'admin', passwordHash: row.passwordHash };
}
