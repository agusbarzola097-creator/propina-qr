import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IDS, apiError, apiSummary, apiTipPage } from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';

let t: TestApp;
let cookie: string;
beforeEach(async () => {
  t = await startTestApp();
  cookie = await t.login();
});
afterEach(() => t.close());

const get = (url: string) => t.app.inject({ method: 'GET', url, headers: { cookie } });

describe('GET /admin/tips', () => {
  it('forwards the filters and the pagination defaults, and returns the page', async () => {
    const response = await get(`/admin/tips?status=approved&from=2026-12-01&staffId=${IDS.staff}`);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(apiTipPage);
    const params = new URL(`http://x${t.api.requests.at(-1)?.url}`).searchParams;
    expect(Object.fromEntries(params)).toEqual({
      status: 'approved',
      from: '2026-12-01',
      staffId: IDS.staff,
      page: '1',
      pageSize: '20',
    });
  });

  it.each(['page=0', 'pageSize=101', 'status=paid', 'from=01-12-2026', `restaurantId=nope`])(
    'answers 400 for ?%s',
    async (query) => {
      const before = t.api.requests.length;
      expect((await get(`/admin/tips?${query}`)).statusCode).toBe(400);
      expect(t.api.requests).toHaveLength(before);
    },
  );

  it('relays 422 INVALID_DATE_RANGE', async () => {
    t.api.on('GET /v1/admin/tips', { status: 422, body: apiError('INVALID_DATE_RANGE') });
    const response = await get('/admin/tips?from=2026-12-31&to=2026-12-01');
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe('INVALID_DATE_RANGE');
  });
});

describe('GET /admin/summary', () => {
  it('returns the api summary', async () => {
    const response = await get('/admin/summary?from=2026-12-01&to=2026-12-31');
    expect(response.json()).toEqual(apiSummary);
  });

  it('answers 400 when from or to is missing', async () => {
    const response = await get('/admin/summary?from=2026-12-01');
    expect(response.statusCode).toBe(400);
    expect(response.json().error.details[0].path).toBe('to');
  });
});
