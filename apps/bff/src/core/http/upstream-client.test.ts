import { describe, expect, it } from 'vitest';
import { UpstreamClient } from './upstream-client.js';

const client = new UpstreamClient({ baseUrl: 'http://api.internal:8080', internalToken: 't' });

describe('UpstreamClient path guard', () => {
  it.each([
    '/v1/staff/by-code/..',
    '/v1/staff/by-code/%2E%2E',
    '/v1/staff/by-code/.',
    '/v1/a/../b',
  ])('refuses %s before any request is made', async (path) => {
    await expect(client.json({ method: 'GET', path })).rejects.toThrow('rewritten');
  });
});
