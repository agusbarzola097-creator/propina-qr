import { describe, expect, it } from 'vitest';
import { createTestApp } from '../../../testing/test-app.js';

describe('GET /health', () => {
  it('answers 200 while the database responds and 503 once it does not', async () => {
    const t = await createTestApp();

    const ok = await t.app.inject({ method: 'GET', url: '/health' });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toEqual({ status: 'ok' });

    await t.database.close();
    const down = await t.app.inject({ method: 'GET', url: '/health' });
    expect(down.statusCode).toBe(503);
    expect(down.json()).toEqual({ status: 'unavailable' });

    await t.app.close();
  });
});
