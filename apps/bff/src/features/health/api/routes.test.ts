import { describe, expect, it } from 'vitest';
import { buildApp } from '../../../app.js';
import { buildTestConfig } from '../../../testing/test-config.js';

describe('GET /health', () => {
  it('responds 200 with status ok', async () => {
    const app = buildApp(buildTestConfig());
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    await app.close();
  });
});
