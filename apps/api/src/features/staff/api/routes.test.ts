import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { authHeaders, createTestApp, type TestApp } from '../../../app.test-support.js';
import { SEED_RESTAURANTS } from '../../restaurants/domain/seed-restaurants.reference.js';
import { SEED_STAFF } from '../domain/seed-staff.reference.js';

const [central, sur] = SEED_RESTAURANTS;
const ana = SEED_STAFF[0];

describe('staff routes', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });
  beforeEach(() => testApp.reset({ seed: true }));
  afterAll(() => testApp.close());

  const call = (method: 'GET' | 'POST' | 'PATCH', url: string, payload?: object) =>
    testApp.app.inject({ method, url, headers: authHeaders, ...(payload ? { payload } : {}) });

  it('lists the four seeded people by name and filters by restaurant and active', async () => {
    const all = (await call('GET', '/v1/admin/staff')).json();
    expect(all.items.map((s: { displayName: string }) => s.displayName)).toEqual([
      'Ana Pérez',
      'Bruno Gómez',
      'Carla Díaz',
      'Diego Romero',
    ]);
    expect(all.items[0]).toMatchObject({
      publicCode: '7KQ2M9XH4P',
      active: true,
      avatarUrl: null,
      restaurant: { id: central?.id, name: 'Bar Central' },
    });
    expect(all.items[0]).not.toHaveProperty('initials');
    expect(all.items[0]).not.toHaveProperty('tipUrl');

    const bySur = (await call('GET', `/v1/admin/staff?restaurantId=${sur?.id}`)).json();
    expect(bySur.items).toHaveLength(2);

    const none = (await call('GET', '/v1/admin/staff?active=false')).json();
    expect(none.items).toEqual([]);
  });

  it('creates a member with a generated public code', async () => {
    const response = await call('POST', '/v1/admin/staff', {
      restaurantId: central?.id,
      displayName: '  Elena ',
      avatarUrl: 'https://example.com/e.jpg',
    });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      displayName: 'Elena',
      active: true,
      avatarUrl: 'https://example.com/e.jpg',
    });
    expect(response.json().publicCode).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
  });

  it('answers 422 RESTAURANT_NOT_FOUND for an unknown restaurant on create and patch', async () => {
    const unknown = '11111111-1111-4111-8111-111111111111';
    const create = await call('POST', '/v1/admin/staff', {
      restaurantId: unknown,
      displayName: 'x',
    });
    expect(create.statusCode).toBe(422);
    expect(create.json().error.code).toBe('RESTAURANT_NOT_FOUND');

    const patch = await call('PATCH', `/v1/admin/staff/${ana?.id}`, { restaurantId: unknown });
    expect(patch.statusCode).toBe(422);
    expect(patch.json().error.code).toBe('RESTAURANT_NOT_FOUND');
  });

  it('validates the body: https avatar, name length, at least one field to patch', async () => {
    const http = await call('POST', '/v1/admin/staff', {
      restaurantId: central?.id,
      displayName: 'x',
      avatarUrl: 'http://example.com/a.jpg',
    });
    expect(http.statusCode).toBe(400);
    const long = await call('POST', '/v1/admin/staff', {
      restaurantId: central?.id,
      displayName: 'x'.repeat(81),
    });
    expect(long.statusCode).toBe(400);
    const empty = await call('PATCH', `/v1/admin/staff/${ana?.id}`, {});
    expect(empty.statusCode).toBe(400);
    expect((await call('GET', '/v1/admin/staff?active=maybe')).statusCode).toBe(400);
  });

  it('deactivates and reactivates without touching the public code', async () => {
    const off = await call('PATCH', `/v1/admin/staff/${ana?.id}`, { active: false });
    expect(off.json()).toMatchObject({ active: false, publicCode: '7KQ2M9XH4P' });
    const on = await call('PATCH', `/v1/admin/staff/${ana?.id}`, { active: true });
    expect(on.json()).toMatchObject({ active: true, publicCode: '7KQ2M9XH4P' });
  });

  it('answers 404 STAFF_NOT_FOUND for an unknown id', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    for (const response of [
      await call('GET', `/v1/admin/staff/${id}`),
      await call('PATCH', `/v1/admin/staff/${id}`, { active: false }),
    ]) {
      expect(response.statusCode).toBe(404);
      expect(response.json().error.code).toBe('STAFF_NOT_FOUND');
    }
  });

  describe('GET /v1/staff/by-code/{publicCode}', () => {
    it('returns the public view with the amount limits', async () => {
      const response = await call('GET', '/v1/staff/by-code/7KQ2M9XH4P');
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        publicCode: '7KQ2M9XH4P',
        displayName: 'Ana Pérez',
        avatarUrl: null,
        restaurant: { name: 'Bar Central' },
        currency: 'ARS',
        amount: { minCents: 10000, maxCents: 10000000, suggestedCents: [100000, 200000, 500000] },
      });
    });

    it('answers 404 STAFF_NOT_FOUND for unknown, malformed and inactive codes', async () => {
      await call('PATCH', `/v1/admin/staff/${ana?.id}`, { active: false });
      for (const code of ['ZZZZZZZZZZ', 'nope', '7KQ2M9XH4P', 'x'.repeat(1024), '']) {
        const response = await call('GET', `/v1/staff/by-code/${code}`);
        expect(response.statusCode).toBe(404);
        expect(response.json().error.code).toBe('STAFF_NOT_FOUND');
      }
    });
  });
});
