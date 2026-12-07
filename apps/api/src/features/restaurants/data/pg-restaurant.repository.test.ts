import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../core/database/pglite-test-database.test-support.js';
import { PgRestaurantRepository } from './pg-restaurant.repository.js';

describe('PgRestaurantRepository', () => {
  let database: TestDatabase;
  let restaurants: PgRestaurantRepository;

  beforeAll(async () => {
    database = await createTestDatabase();
    restaurants = new PgRestaurantRepository(database.db);
  });
  beforeEach(() => database.reset());
  afterAll(() => database.close());

  it('creates, finds, lists by name and updates', async () => {
    const sur = await restaurants.create({ name: 'Bar Sur', address: 'Calle 2' });
    await restaurants.create({ name: 'Bar Central', address: 'Calle 1' });

    expect(sur.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(await restaurants.findById(sur.id)).toEqual(sur);
    expect((await restaurants.list()).map((r) => r.name).sort()).toEqual([
      'Bar Central',
      'Bar Sur',
    ]);

    const updated = await restaurants.update(sur.id, { address: 'Calle 9' });
    expect(updated).toMatchObject({ id: sur.id, name: 'Bar Sur', address: 'Calle 9' });
  });

  it('returns null for an unknown id', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(await restaurants.findById(id)).toBeNull();
    expect(await restaurants.update(id, { name: 'x' })).toBeNull();
  });
});
