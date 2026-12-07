import type { AdminUser } from './admin-user.entity.js';
import type { AdminUserRepository } from './repositories/admin-user.repository.js';
import { DECOY_PASSWORD_HASH } from './decoy-password-hash.reference.js';
import { Email } from './email.value-object.js';
import { InvalidCredentialsError } from './invalid-credentials.error.js';
import type { PasswordHasher } from './repositories/password-hasher.repository.js';

export interface VerifyAdminCredentialsInput {
  readonly email: string;
  readonly password: string;
}
export interface VerifyAdminCredentialsOutput {
  readonly admin: Pick<AdminUser, 'id' | 'email' | 'role'>;
}

export class VerifyAdminCredentialsUseCase {
  constructor(
    private readonly admins: AdminUserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: VerifyAdminCredentialsInput): Promise<VerifyAdminCredentialsOutput> {
    const user = await this.admins.findByEmail(Email.normalize(input.email).value);
    const matches = await this.hasher.verify(
      user?.passwordHash ?? DECOY_PASSWORD_HASH,
      input.password,
    );
    if (!user || !matches) throw new InvalidCredentialsError();
    return { admin: { id: user.id, email: user.email, role: user.role } };
  }
}
