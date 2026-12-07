import { describe, expect, it } from 'vitest';
import { FakeAdminUserRepository } from '../testing/fake-admin-user.repository.js';
import { FakePasswordHasher } from '../testing/fake-password-hasher.repository.js';
import { DECOY_PASSWORD_HASH } from './decoy-password-hash.reference.js';
import { VerifyAdminCredentialsUseCase } from './verify-admin-credentials.use-case.js';

const admin = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'admin@example.com',
  role: 'admin' as const,
  passwordHash: 'hash-of:correct-password',
};

function build() {
  const hasher = new FakePasswordHasher();
  const useCase = new VerifyAdminCredentialsUseCase(new FakeAdminUserRepository([admin]), hasher);
  return { hasher, useCase };
}

describe('VerifyAdminCredentialsUseCase', () => {
  it('returns the admin without the hash when credentials match, normalizing the email', async () => {
    const { useCase } = build();
    const output = await useCase.execute({
      email: '  Admin@Example.COM ',
      password: 'correct-password',
    });
    expect(output).toEqual({
      admin: { id: admin.id, email: 'admin@example.com', role: 'admin' },
    });
  });

  it('rejects a wrong password with INVALID_CREDENTIALS', async () => {
    const { useCase } = build();
    await expect(useCase.execute({ email: admin.email, password: 'wrong' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      statusCode: 401,
    });
  });

  it('rejects an unknown email the same way, still verifying against the decoy hash', async () => {
    const { useCase, hasher } = build();
    await expect(
      useCase.execute({ email: 'nobody@example.com', password: 'correct-password' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', statusCode: 401 });
    expect(hasher.verifiedHashes).toEqual([DECOY_PASSWORD_HASH]);
  });
});
