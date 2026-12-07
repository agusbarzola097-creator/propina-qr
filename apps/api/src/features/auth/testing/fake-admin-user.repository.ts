import type { AdminUser } from '../domain/admin-user.entity.js';
import type { AdminUserRepository } from '../domain/repositories/admin-user.repository.js';

export class FakeAdminUserRepository implements AdminUserRepository {
  constructor(private readonly users: readonly AdminUser[]) {}

  async findByEmail(email: string): Promise<AdminUser | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }
}
