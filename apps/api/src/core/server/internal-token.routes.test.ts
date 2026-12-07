import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { authHeaders, createTestApp, type TestApp } from '../../app.test-support.js';

const PROTECTED_ROUTES = [
  { method: 'GET', url: '/v1/admin/restaurants' },
  { method: 'POST', url: '/v1/admin/restaurants' },
  { method: 'GET', url: '/v1/admin/staff' },
  { method: 'GET', url: '/v1/admin/tips' },
  { method: 'GET', url: '/v1/admin/summary?from=2026-12-01&to=2026-12-31' },
  { method: 'POST', url: '/v1/admin/auth/verify' },
  { method: 'GET', url: '/v1/staff/by-code/7KQ2M9XH4P' },
  { method: 'GET', url: '/does-not-exist' },
] as const;

describe('X-Internal-Token', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });
  afterAll(() => testApp.close());

  it.each(PROTECTED_ROUTES)('$method $url responds 401 without a token', async (route) => {
    const response = await testApp.app.inject(route);
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: { code: 'UNAUTHORIZED_CALLER', message: 'Missing or invalid internal token' },
    });
  });

  it('responds 401 with a wrong token', async () => {
    const response = await testApp.app.inject({
      method: 'GET',
      url: '/v1/admin/restaurants',
      headers: { 'x-internal-token': 'wrong-token-wrong-token' },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('UNAUTHORIZED_CALLER');
  });

  it('lets a request with the token through and answers 404 for an unknown route', async () => {
    const response = await testApp.app.inject({
      method: 'GET',
      url: '/does-not-exist',
      headers: authHeaders,
    });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('NOT_FOUND');
  });

  it('echoes the request id it was given', async () => {
    const response = await testApp.app.inject({
      method: 'GET',
      url: '/health',
      headers: { 'x-request-id': 'req-123' },
    });
    expect(response.headers['x-request-id']).toBe('req-123');
  });
});
