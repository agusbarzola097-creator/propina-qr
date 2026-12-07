import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../../app.js';
import { createTestApp, type TestApp } from '../../../app.test-support.js';

describe('GET /health', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });
  afterAll(() => testApp.close());

  it('responds 200 ok without a token after SELECT 1', async () => {
    const response = await testApp.app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('responds 503 unavailable when the database does not answer', async () => {
    const broken = {
      execute: async () => {
        throw new Error('connection refused');
      },
    };
    const app = buildApp({
      config: { logLevel: 'silent', internalApiToken: 'a-token-with-enough-length' },
      db: broken as never,
    });
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: 'unavailable' });
    await app.close();
  });
});
