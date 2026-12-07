import { errorEnvelopeSchema } from '@propina/bff-contract';
import { IDS, PUBLIC_CODE } from './testing/api-fixtures.js';
import { startTestApp } from './testing/test-app.js';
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
  const origin = async (value: string) => {
    const app = buildApp(buildTestConfig());
    try {
      return await app.inject({ method: 'GET', url: '/health', headers: { origin: value } });
    } finally {
      await app.close();
    }
  };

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

describe('request id', () => {
  const requestIdFor = async (header?: string) => {
    const t = await startTestApp();
    try {
      await t.app.inject({
        method: 'GET',
        url: `/tip/staff/${PUBLIC_CODE}`,
        headers: header === undefined ? {} : { 'x-request-id': header },
      });
      return t.api.requests[0]?.headers['x-request-id'];
    } finally {
      await t.close();
    }
  };

  it('forwards a request id that is a UUID', async () => {
    expect(await requestIdFor(IDS.idempotencyKey)).toBe(IDS.idempotencyKey);
  });

  it.each(['x'.repeat(5000), 'not-a-uuid', '<script>alert(1)</script>'])(
    'replaces a request id that is not a UUID (%.20s)',
    async (header) => {
      const forwarded = await requestIdFor(header);
      expect(forwarded).not.toBe(header);
      expect(forwarded).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    },
  );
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
