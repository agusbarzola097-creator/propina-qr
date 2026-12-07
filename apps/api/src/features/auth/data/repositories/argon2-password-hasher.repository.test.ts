import { hash, verify } from '@node-rs/argon2';
import { describe, expect, it } from 'vitest';
import { DECOY_PASSWORD_HASH } from '../../domain/decoy-password-hash.reference.js';
import { Argon2PasswordHasher } from './argon2-password-hasher.repository.js';

describe('Argon2PasswordHasher', () => {
  const hasher = new Argon2PasswordHasher();

  it('produces argon2id PHC hashes that verify only the right password', async () => {
    const stored = await hash('correct horse');
    expect(stored).toMatch(/^\$argon2id\$/);
    expect(await hasher.verify(stored, 'correct horse')).toBe(true);
    expect(await hasher.verify(stored, 'wrong horse')).toBe(false);
  });

  it('reads a malformed stored hash as a mismatch', async () => {
    expect(await hasher.verify('not-a-hash', 'anything')).toBe(false);
  });

  // The decoy keeps an unknown email as slow as a wrong password; a malformed one would
  // throw (or return early) and give the timing away.
  it('verifies the decoy hash as a mismatch without throwing', async () => {
    await expect(verify(DECOY_PASSWORD_HASH, 'x')).resolves.toBe(false);
  });
});
