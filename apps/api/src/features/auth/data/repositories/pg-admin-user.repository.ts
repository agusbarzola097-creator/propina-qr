import { eq } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import type { AdminUser } from '../../domain/admin-user.entity.js';
import type { AdminUserRepository } from '../../domain/repositories/admin-user.repository.js';
import { toAdminUser } from '../admin-user.mapper.js';
import { adminUsersTable } from '../admin-user.model.js';

export class PgAdminUserRepository implements AdminUserRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(email: string): Promise<AdminUser | null> {
    const [row] = await this.db
      .select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.email, email));
    return row ? toAdminUser(row) : null;
  }
}
