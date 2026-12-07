import QRCode from 'qrcode';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IDS, PUBLIC_CODE, apiStaff } from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';
import { TEST_TIP_WEB_URL } from '../../../testing/test-config.js';

let t: TestApp;
let cookie: string;
beforeEach(async () => {
  t = await startTestApp();
  cookie = await t.login();
});
afterEach(() => t.close());

const call = (method: 'GET' | 'POST' | 'PATCH', url: string, payload?: object) =>
  t.app.inject({ method, url, headers: { cookie }, payload });

const TIP_URL = `${TEST_TIP_WEB_URL}/t/${PUBLIC_CODE}`;
const staffWithDerived = { ...apiStaff, initials: 'AP', tipUrl: TIP_URL };

describe('/admin/staff', () => {
  it('adds initials and tipUrl to every staff the api sends', async () => {
    expect((await call('GET', '/admin/staff')).json()).toEqual({ items: [staffWithDerived] });
    expect((await call('GET', `/admin/staff/${IDS.staff}`)).json()).toEqual(staffWithDerived);
    const created = await call('POST', '/admin/staff', {
      restaurantId: IDS.restaurant,
      displayName: 'Ana Pérez',
      avatarUrl: null,
    });
    expect(created.statusCode).toBe(201);
    expect(created.json()).toEqual(staffWithDerived);
    expect((await call('PATCH', `/admin/staff/${IDS.staff}`, { active: false })).json()).toEqual(
      staffWithDerived,
    );
    expect(JSON.parse(t.api.requests.at(-1)?.body.toString('utf8') ?? '')).toEqual({
      active: false,
    });
  });

  it('forwards the list filters as the api expects them', async () => {
    await call('GET', `/admin/staff?restaurantId=${IDS.restaurant}&active=false`);
    const params = new URL(`http://x${t.api.requests.at(-1)?.url}`).searchParams;
    expect(Object.fromEntries(params)).toEqual({ restaurantId: IDS.restaurant, active: 'false' });
  });

  it.each([
    [
      'POST',
      '/admin/staff',
      { restaurantId: IDS.restaurant, displayName: 'x', avatarUrl: 'http://a.test/x.png' },
    ],
    ['POST', '/admin/staff', { restaurantId: 'nope', displayName: 'x' }],
    ['POST', '/admin/staff', { restaurantId: IDS.restaurant, displayName: 'x'.repeat(81) }],
    ['PATCH', `/admin/staff/${IDS.staff}`, {}],
    ['GET', '/admin/staff?active=maybe', undefined],
  ] as const)('answers 400 for %s %s with %j', async (method, url, payload) => {
    const before = t.api.requests.length;
    expect((await call(method, url, payload)).statusCode).toBe(400);
    expect(t.api.requests).toHaveLength(before);
  });

  it('relays 404 STAFF_NOT_FOUND and 422 RESTAURANT_NOT_FOUND', async () => {
    expect((await call('GET', `/admin/staff/${IDS.missing}`)).json().error.code).toBe(
      'STAFF_NOT_FOUND',
    );
    t.api.on('POST /v1/admin/staff', {
      status: 422,
      body: { error: { code: 'RESTAURANT_NOT_FOUND', message: 'no' } },
    });
    const response = await call('POST', '/admin/staff', {
      restaurantId: IDS.missing,
      displayName: 'Ana',
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe('RESTAURANT_NOT_FOUND');
  });
});

describe('GET /admin/staff/{id}/qr', () => {
  const pngSize = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];

  it('draws a 1024 px PNG by default, inline', async () => {
    const response = await call('GET', `/admin/staff/${IDS.staff}/qr`);
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('image/png');
    expect(response.headers['content-disposition']).toBe('inline');
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toBe("default-src 'none'");
    const png = response.rawPayload;
    expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect(pngSize(png)).toEqual([1024, 1024]);
    expect(t.api.requests.at(-1)?.url).toBe(`/v1/admin/staff/${IDS.staff}`);
  });

  it('draws the SVG of the tip URL, as an attachment on request', async () => {
    const response = await call('GET', `/admin/staff/${IDS.staff}/qr?format=svg&download=true`);
    expect(response.headers['content-type']).toBe('image/svg+xml');
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename="qr-${PUBLIC_CODE}.svg"`,
    );
    const expected = await QRCode.toString(TIP_URL, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 4,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    expect(response.body).toBe(expected);
  });

  it('names a downloaded PNG after the public code', async () => {
    const response = await call('GET', `/admin/staff/${IDS.staff}/qr?download=true`);
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename="qr-${PUBLIC_CODE}.png"`,
    );
  });

  it('works for inactive staff', async () => {
    t.api.on(`GET /v1/admin/staff/${IDS.staff}`, {
      status: 200,
      body: { ...apiStaff, active: false },
    });
    expect((await call('GET', `/admin/staff/${IDS.staff}/qr`)).statusCode).toBe(200);
  });

  it('relays 404 STAFF_NOT_FOUND and answers 400 for an unknown format', async () => {
    const missing = await call('GET', `/admin/staff/${IDS.missing}/qr`);
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error.code).toBe('STAFF_NOT_FOUND');
    expect((await call('GET', `/admin/staff/${IDS.staff}/qr?format=gif`)).statusCode).toBe(400);
  });
});
