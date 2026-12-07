import { errorEnvelopeSchema } from '@propina/bff-contract';
import { buildTestConfig } from './testing/test-config.js';
import { describe, expect, it } from 'vitest';
import { buildApp } from './app.js';

describe('unknown route', () => {
  it('responds 404 with the contract error envelope', async () => {
    const app = buildApp(buildTestConfig());
    const response = await app.inject({ method: 'GET', url: '/nope' });
    expect(response.statusCode).toBe(404);
    expect(errorEnvelopeSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
    await app.close();
  });
});

describe('CORS', () => {
  const origin = (value: string) =>
    buildApp(buildTestConfig()).inject({
      method: 'GET',
      url: '/health',
      headers: { origin: value },
    });

  it('allows the two frontends and no credentials', async () => {
    const response = await origin('https://tip.example.test');
    expect(response.headers['access-control-allow-origin']).toBe('https://tip.example.test');
    expect(response.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('gives any other origin no CORS headers', async () => {
    const response = await origin('https://evil.example.test');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('health', () => {
  it('is never rate limited', async () => {
    const app = buildApp(buildTestConfig());
    for (let i = 0; i < 305; i += 1) {
      expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
    }
    await app.close();
  });

  it('limits every other route to 300 per minute per client', async () => {
    const app = buildApp(buildTestConfig());
    for (let i = 0; i < 300; i += 1) {
      expect((await app.inject({ method: 'GET', url: '/admin/me' })).statusCode).toBe(401);
    }
    expect((await app.inject({ method: 'GET', url: '/admin/me' })).statusCode).toBe(429);
    await app.close();
  });
});
