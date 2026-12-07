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
