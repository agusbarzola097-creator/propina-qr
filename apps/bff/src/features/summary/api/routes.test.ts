import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiSummary } from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';

let t: TestApp;
let cookie: string;
beforeEach(async () => {
  t = await startTestApp();
  cookie = await t.login();
});
afterEach(() => t.close());

const get = (url: string) => t.app.inject({ method: 'GET', url, headers: { cookie } });

describe('GET /admin/summary', () => {
  it('returns the api summary', async () => {
    const response = await get('/admin/summary?from=2026-12-01&to=2026-12-31');
    expect(response.json()).toEqual(apiSummary);
  });

  it('answers 400 VALIDATION_ERROR before the api for a date before 1900', async () => {
    const before = t.api.requests.length;
    const response = await get('/admin/summary?from=1899-12-31&to=2026-12-31');
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(response.json().error.details[0].path).toBe('from');
    expect(t.api.requests).toHaveLength(before);
  });

  it('answers 400 when from or to is missing', async () => {
    const response = await get('/admin/summary?from=2026-12-01');
    expect(response.statusCode).toBe(400);
    expect(response.json().error.details[0].path).toBe('to');
  });
});
