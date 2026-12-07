import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../../core/database/pglite-test-database.test-support.js';
import { PgRestaurantRepository } from '../../../restaurants/data/pg-restaurant.repository.js';
import { PgRestaurantLookup } from './pg-restaurant-lookup.repository.js';
import { PgStaffRepository } from './pg-staff.repository.js';

describe('PgStaffRepository', () => {
  let database: TestDatabase;
  let staff: PgStaffRepository;
  let restaurantId: string;
  let otherRestaurantId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    staff = new PgStaffRepository(database.db);
  });
  beforeEach(async () => {
    await database.reset();
    const restaurants = new PgRestaurantRepository(database.db);
    restaurantId = (await restaurants.create({ name: 'Bar Central', address: 'Calle 1' })).id;
    otherRestaurantId = (await restaurants.create({ name: 'Bar Sur', address: 'Calle 2' })).id;
  });
  afterAll(() => database.close());

  const insert = (displayName: string, publicCode: string, rid = restaurantId) =>
    staff.insert({ restaurantId: rid, displayName, avatarUrl: null, publicCode });

  it('inserts an active member with the restaurant name joined in', async () => {
    const created = await insert('Ana Pérez', '7KQ2M9XH4P');
    expect(created).toMatchObject({
      displayName: 'Ana Pérez',
      active: true,
      avatarUrl: null,
      publicCode: '7KQ2M9XH4P',
      restaurant: { id: restaurantId, name: 'Bar Central' },
    });
    expect(created?.createdAt).toBeInstanceOf(Date);
  });

  it('returns null, without inserting, when the public code is taken', async () => {
    await insert('Ana', '7KQ2M9XH4P');
    expect(await insert('Bruno', '7KQ2M9XH4P')).toBeNull();
    expect(await staff.listByName({})).toHaveLength(1);
  });

  it('lists by name and filters by restaurant and active', async () => {
    await insert('Zoe', 'AAAAAAAAAA');
    const ana = await insert('Ana', 'BBBBBBBBBB');
    await insert('Bruno', 'CCCCCCCCCC', otherRestaurantId);
    await staff.update(ana?.id ?? '', { active: false });

    const names = async (filter: Parameters<typeof staff.listByName>[0]) =>
      (await staff.listByName(filter)).map((s) => s.displayName);
    expect(await names({})).toEqual(['Ana', 'Bruno', 'Zoe']);
    expect(await names({ restaurantId })).toEqual(['Ana', 'Zoe']);
    expect(await names({ active: true })).toEqual(['Bruno', 'Zoe']);
    expect(await names({ active: false })).toEqual(['Ana']);
    expect(await names({ restaurantId, active: true })).toEqual(['Zoe']);
  });

  it('finds an active member by public code and hides an inactive one', async () => {
    const ana = await insert('Ana', '7KQ2M9XH4P');
    expect((await staff.findActiveByPublicCode('7KQ2M9XH4P'))?.id).toBe(ana?.id);
    expect(await staff.findActiveByPublicCode('ZZZZZZZZZZ')).toBeNull();

    await staff.update(ana?.id ?? '', { active: false });
    expect(await staff.findActiveByPublicCode('7KQ2M9XH4P')).toBeNull();
    expect((await staff.findById(ana?.id ?? ''))?.active).toBe(false);
  });

  it('updates fields, moves the member and clears the avatar, keeping the public code', async () => {
    const ana = await staff.insert({
      restaurantId,
      displayName: 'Ana',
      avatarUrl: 'https://example.com/a.jpg',
      publicCode: '7KQ2M9XH4P',
    });
    const updated = await staff.update(ana?.id ?? '', {
      displayName: 'Ana P.',
      restaurantId: otherRestaurantId,
      avatarUrl: null,
    });
    expect(updated).toMatchObject({
      displayName: 'Ana P.',
      avatarUrl: null,
      publicCode: '7KQ2M9XH4P',
      restaurant: { id: otherRestaurantId, name: 'Bar Sur' },
    });
  });

  it('returns null when updating or finding an unknown id', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(await staff.update(id, { active: false })).toBeNull();
    expect(await staff.findById(id)).toBeNull();
  });

  it('PgRestaurantLookup tells whether a restaurant exists', async () => {
    const lookup = new PgRestaurantLookup(database.db);
    expect(await lookup.exists(restaurantId)).toBe(true);
    expect(await lookup.exists('11111111-1111-4111-8111-111111111111')).toBe(false);
  });
});
