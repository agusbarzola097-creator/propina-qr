import type { PasswordHasher } from '../domain/repositories/password-hasher.repository.js';

// Records each hash it was asked to verify; a hash "matches" when it is `hash-of:<password>`.
export class FakePasswordHasher implements PasswordHasher {
  readonly verifiedHashes: string[] = [];

  async verify(passwordHash: string, password: string): Promise<boolean> {
    this.verifiedHashes.push(passwordHash);
    return passwordHash === `hash-of:${password}`;
  }
}
