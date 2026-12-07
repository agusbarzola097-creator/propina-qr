import { verify } from '@node-rs/argon2';
import type { PasswordHasher } from '../../domain/repositories/password-hasher.repository.js';

export class Argon2PasswordHasher implements PasswordHasher {
  async verify(passwordHash: string, password: string): Promise<boolean> {
    try {
      return await verify(passwordHash, password);
    } catch {
      // A malformed stored hash must read as a mismatch, not as a 500 that tells it apart.
      return false;
    }
  }
}
