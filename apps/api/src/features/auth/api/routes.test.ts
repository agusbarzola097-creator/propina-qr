import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  authHeaders,
  createTestApp,
  TEST_ADMIN_EMAIL,
  TEST_ADMIN_PASSWORD,
  type TestApp,
} from '../../../app.test-support.js';

describe('POST /v1/admin/auth/verify', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await testApp.reset({ seed: true });
  });
  afterAll(() => testApp.close());

  const verify = (payload: object) =>
    testApp.app.inject({
      method: 'POST',
      url: '/v1/admin/auth/verify',
      headers: authHeaders,
      payload,
    });

  it('returns the admin for the seeded credentials, case and spaces ignored in the email', async () => {
    const response = await verify({
      email: ` ${TEST_ADMIN_EMAIL.toUpperCase()} `,
      password: TEST_ADMIN_PASSWORD,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      admin: {
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        email: TEST_ADMIN_EMAIL,
        role: 'admin',
      },
    });
    expect(response.body).not.toContain('hash');
  });

  it('answers the same 401 INVALID_CREDENTIALS for a wrong password and an unknown email', async () => {
    const wrongPassword = await verify({ email: TEST_ADMIN_EMAIL, password: 'nope' });
    const unknownEmail = await verify({
      email: 'nobody@example.com',
      password: TEST_ADMIN_PASSWORD,
    });
    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.statusCode).toBe(401);
    expect(wrongPassword.json()).toEqual(unknownEmail.json());
    expect(wrongPassword.json().error.code).toBe('INVALID_CREDENTIALS');
  });

  it('answers 400 VALIDATION_ERROR for a missing field', async () => {
    const response = await verify({ email: TEST_ADMIN_EMAIL });
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ path: 'password' }],
    });
  });
});
