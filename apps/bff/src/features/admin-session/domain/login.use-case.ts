import type { Admin } from './admin.entity.js';
import type { AdminCredentialsRepository } from './admin-credentials.repository.js';

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

/** What the session cookie carries; `exp` is absolute, in unix seconds. */
export interface LoginSession {
  readonly sub: string;
  readonly email: string;
  readonly role: 'admin';
  readonly exp: number;
}

export interface LoginOutput {
  readonly admin: Admin;
  readonly session: LoginSession;
}

export class LoginUseCase {
  constructor(
    private readonly credentials: AdminCredentialsRepository,
    private readonly ttlSeconds: number,
    private readonly nowInSeconds: () => number,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const admin = await this.credentials.verify(input);
    return {
      admin,
      session: {
        sub: admin.id,
        email: admin.email,
        role: admin.role,
        exp: this.nowInSeconds() + this.ttlSeconds,
      },
    };
  }
}
