import type { Admin, LoginBody } from '@propina/bff-contract';

export interface AdminCredentialsRepository {
  /** Resolves with the admin when the credentials are right; the api's 401 is thrown otherwise. */
  verify(credentials: LoginBody): Promise<Admin>;
}
