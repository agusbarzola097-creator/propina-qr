import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IDS, apiRestaurant } from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';

let t: TestApp;
let cookie: string;
beforeEach(async () => {
  t = await startTestApp();
  cookie = await t.login();
});
afterEach(() => t.close());

const call = (method: 'GET' | 'POST' | 'PATCH', url: string, payload?: object) =>
  t.app.inject({ method, url, headers: { cookie }, payload });

describe('/admin/restaurants', () => {
  it('lists, reads, creates and updates through the api', async () => {
    expect((await call('GET', '/admin/restaurants')).json()).toEqual({ items: [apiRestaurant] });
    expect((await call('GET', `/admin/restaurants/${IDS.restaurant}`)).json()).toEqual(
      apiRestaurant,
    );
    const created = await call('POST', '/admin/restaurants', {
      name: ' Bar Central ',
      address: 'Av. X 1',
    });
    expect(created.statusCode).toBe(201);
    expect(JSON.parse(t.api.requests.at(-1)?.body.toString('utf8') ?? '')).toEqual({
      name: 'Bar Central',
      address: 'Av. X 1',
    });
    const updated = await call('PATCH', `/admin/restaurants/${IDS.restaurant}`, { name: 'Nuevo' });
    expect(updated.statusCode).toBe(200);
    expect(t.api.requests.at(-1)?.method).toBe('PATCH');
    expect(updated.headers['cache-control']).toBe('no-store');
  });

  it.each([
    ['POST', '/admin/restaurants', { name: '', address: 'x' }],
    ['POST', '/admin/restaurants', { name: 'x'.repeat(121), address: 'x' }],
    ['PATCH', `/admin/restaurants/${IDS.restaurant}`, {}],
  ] as const)('answers 400 for %s %s with %j', async (method, url, payload) => {
    const before = t.api.requests.length;
    expect((await call(method, url, payload)).statusCode).toBe(400);
    expect(t.api.requests).toHaveLength(before);
  });

  it('relays 404 RESTAURANT_NOT_FOUND', async () => {
    const response = await call('GET', `/admin/restaurants/${IDS.missing}`);
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('RESTAURANT_NOT_FOUND');
  });

  it('answers 415 to a mutation that is not JSON', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/admin/restaurants',
      headers: { cookie, 'content-type': 'text/plain' },
      payload: 'name=x',
    });
    expect(response.statusCode).toBe(415);
  });
});
