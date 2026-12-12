import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { authHeaders, createTestApp, type TestApp } from '../../../app.test-support.js';
import { SEED_RESTAURANTS } from '../../restaurants/domain/seed-restaurants.reference.js';
import { SEED_STAFF } from '../../staff/domain/seed-staff.reference.js';
import { insertTip } from '../testing/tip-fixtures.test-support.js';

const [central, sur] = SEED_RESTAURANTS;
const [ana, , carla] = SEED_STAFF;
if (!central || !sur || !ana || !carla) throw new Error('seed data is missing');

describe('reporting routes', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });
  beforeEach(() => testApp.reset({ seed: true }));
  afterAll(() => testApp.close());

  const get = (url: string) => testApp.app.inject({ method: 'GET', url, headers: authHeaders });

  describe('GET /v1/admin/tips', () => {
    it('returns the pagination envelope with defaults and the contract item shape', async () => {
      await insertTip(testApp.database.db, {
        staffId: ana.id,
        restaurantId: central.id,
        createdAt: '2026-12-07T15:00:00Z',
        paidAt: '2026-12-07T15:04:05Z',
        message: '¡Gracias!',
      });
      const response = await get('/v1/admin/tips');
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        items: [
          {
            id: expect.any(String),
            status: 'approved',
            amountCents: 100000,
            currency: 'ARS',
            message: '¡Gracias!',
            payerName: null,
            staff: { id: ana.id, displayName: 'Ana Pérez' },
            restaurant: { id: central.id, name: 'Bar Central' },
            providerPaymentId: null,
            createdAt: '2026-12-07T15:00:00.000Z',
            paidAt: '2026-12-07T15:04:05.000Z',
          },
        ],
        page: 1,
        pageSize: 20,
        total: 1,
      });
    });

    it('applies filters and pagination, and a page past the end is empty', async () => {
      for (let day = 1; day <= 3; day += 1) {
        await insertTip(testApp.database.db, {
          staffId: carla.id,
          restaurantId: sur.id,
          createdAt: `2026-12-0${day}T15:00:00Z`,
          status: 'pending',
        });
      }
      await insertTip(testApp.database.db, {
        staffId: ana.id,
        restaurantId: central.id,
        createdAt: '2026-12-04T15:00:00Z',
      });

      const filtered = (
        await get(`/v1/admin/tips?restaurantId=${sur.id}&status=pending&from=2026-12-02&pageSize=1`)
      ).json();
      expect(filtered).toMatchObject({ page: 1, pageSize: 1, total: 2 });
      expect(filtered.items).toHaveLength(1);
      expect(filtered.items[0].createdAt).toBe('2026-12-03T15:00:00.000Z');

      const beyond = (await get('/v1/admin/tips?page=9')).json();
      expect(beyond).toMatchObject({ items: [], page: 9, total: 4 });
    });

    it.each([
      ['/v1/admin/tips?pageSize=101', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?pageSize=0', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?page=0', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?status=paid', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?restaurantId=nope', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?from=2026-02-30', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?from=07-12-2026', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?from=2026-12-31&to=2026-12-01', 422, 'INVALID_DATE_RANGE'],
    ])('%s answers %i %s', async (url, status, code) => {
      const response = await get(url);
      expect(response.statusCode).toBe(status);
      expect(response.json().error.code).toBe(code);
    });
  });

  describe('GET /v1/admin/summary', () => {
    it('returns the contract shape over approved tips of the period', async () => {
      await insertTip(testApp.database.db, {
        staffId: ana.id,
        restaurantId: central.id,
        createdAt: '2026-12-05T15:00:00Z',
        amountCents: 500_000,
      });
      await insertTip(testApp.database.db, {
        staffId: carla.id,
        restaurantId: sur.id,
        createdAt: '2026-12-06T15:00:00Z',
        amountCents: 100_000,
      });
      await insertTip(testApp.database.db, {
        staffId: carla.id,
        restaurantId: sur.id,
        createdAt: '2026-12-06T15:00:00Z',
        status: 'pending',
        amountCents: 700_000,
      });

      const response = await get('/v1/admin/summary?from=2026-12-01&to=2026-12-31');
      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body).toMatchObject({
        from: '2026-12-01',
        to: '2026-12-31',
        currency: 'ARS',
        totalCents: 600_000,
        approvedCount: 2,
      });
      expect(body.byRestaurant).toEqual([
        {
          restaurant: { id: central.id, name: 'Bar Central' },
          totalCents: 500_000,
          approvedCount: 1,
        },
        {
          restaurant: { id: sur.id, name: 'Parrilla del Sur' },
          totalCents: 100_000,
          approvedCount: 1,
        },
      ]);
      expect(body.byStaff[0]).toEqual({
        staff: { id: ana.id, displayName: 'Ana Pérez', active: true },
        restaurant: { id: central.id, name: 'Bar Central' },
        totalCents: 500_000,
        approvedCount: 1,
      });
      expect(body.byStaff).toHaveLength(4);
    });

    it.each([
      ['/v1/admin/summary', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/summary?from=2026-12-01', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/summary?to=2026-12-01', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/summary?from=2026-12-31&to=2026-12-01', 422, 'INVALID_DATE_RANGE'],
      ['/v1/admin/summary?from=0000-01-01&to=2026-12-01', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?from=0000-01-01', 400, 'VALIDATION_ERROR'],
      ['/v1/admin/tips?to=1899-12-31', 400, 'VALIDATION_ERROR'],
    ])('%s answers %i %s', async (url, status, code) => {
      const response = await get(url);
      expect(response.statusCode).toBe(status);
      expect(response.json().error.code).toBe(code);
    });
  });
});
