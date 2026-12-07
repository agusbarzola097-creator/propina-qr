import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { authHeaders, createTestApp, type TestApp } from '../../../app.test-support.js';

describe('restaurant routes', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });
  beforeEach(() => testApp.reset());
  afterAll(() => testApp.close());

  const call = (method: 'GET' | 'POST' | 'PATCH', url: string, payload?: object) =>
    testApp.app.inject({ method, url, headers: authHeaders, ...(payload ? { payload } : {}) });

  it('creates, trims, reads, edits and lists by name', async () => {
    const created = await call('POST', '/v1/admin/restaurants', {
      name: '  Bar Sur ',
      address: ' Calle 2 ',
    });
    expect(created.statusCode).toBe(201);
    const restaurant = created.json();
    expect(restaurant).toMatchObject({ name: 'Bar Sur', address: 'Calle 2' });
    expect(restaurant.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);

    await call('POST', '/v1/admin/restaurants', { name: 'Bar Central', address: 'Calle 1' });

    const patched = await call('PATCH', `/v1/admin/restaurants/${restaurant.id}`, {
      address: 'Calle 9',
    });
    expect(patched.statusCode).toBe(200);
    expect(patched.json()).toMatchObject({ name: 'Bar Sur', address: 'Calle 9' });

    const read = await call('GET', `/v1/admin/restaurants/${restaurant.id}`);
    expect(read.json()).toMatchObject({ id: restaurant.id, address: 'Calle 9' });

    const list = await call('GET', '/v1/admin/restaurants');
    expect(list.json().items.map((r: { name: string }) => r.name)).toEqual([
      'Bar Central',
      'Bar Sur',
    ]);
  });

  it('answers 404 RESTAURANT_NOT_FOUND for an unknown id', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    for (const response of [
      await call('GET', `/v1/admin/restaurants/${id}`),
      await call('PATCH', `/v1/admin/restaurants/${id}`, { name: 'x' }),
    ]) {
      expect(response.statusCode).toBe(404);
      expect(response.json().error.code).toBe('RESTAURANT_NOT_FOUND');
    }
  });

  it('answers 400 VALIDATION_ERROR with details for invalid input', async () => {
    const empty = await call('POST', '/v1/admin/restaurants', { name: '   ', address: 'x' });
    expect(empty.statusCode).toBe(400);
    expect(empty.json().error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ path: 'name' }],
    });

    const noFields = await call(
      'PATCH',
      '/v1/admin/restaurants/11111111-1111-4111-8111-111111111111',
      {},
    );
    expect(noFields.statusCode).toBe(400);

    const badId = await call('GET', '/v1/admin/restaurants/not-a-uuid');
    expect(badId.statusCode).toBe(400);
    expect(badId.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('answers 415 for a mutation that is not JSON', async () => {
    const response = await testApp.app.inject({
      method: 'POST',
      url: '/v1/admin/restaurants',
      headers: { ...authHeaders, 'content-type': 'text/plain' },
      payload: 'name=x',
    });
    expect(response.statusCode).toBe(415);
    expect(response.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});
