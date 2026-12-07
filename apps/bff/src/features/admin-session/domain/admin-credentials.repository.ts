import type { Admin } from './admin.entity.js';

export interface AdminCredentials {
  readonly email: string;
  readonly password: string;
}

export interface AdminCredentialsRepository {
  /** Resolves with the admin when the credentials are right; the api's 401 is thrown otherwise. */
  verify(credentials: AdminCredentials): Promise<Admin>;
}
