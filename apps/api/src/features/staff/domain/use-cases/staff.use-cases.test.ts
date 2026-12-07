import { beforeEach, describe, expect, it } from 'vitest';
import { FakeRestaurantLookup } from '../../testing/fake-restaurant-lookup.repository.js';
import { FakeStaffRepository } from '../../testing/fake-staff.repository.js';
import { PublicCode } from '../public-code.value-object.js';
import { CreateStaffUseCase } from './create-staff.use-case.js';
import { GetStaffByCodeUseCase } from './get-staff-by-code.use-case.js';
import { ListStaffUseCase } from './list-staff.use-case.js';
import { UpdateStaffUseCase } from './update-staff.use-case.js';

const RESTAURANT = '11111111-1111-4111-8111-111111111111';
const OTHER_RESTAURANT = '22222222-2222-4222-8222-222222222222';

describe('staff use-cases', () => {
  let staff: FakeStaffRepository;
  let restaurants: FakeRestaurantLookup;

  beforeEach(() => {
    staff = new FakeStaffRepository();
    restaurants = new FakeRestaurantLookup([RESTAURANT, OTHER_RESTAURANT]);
  });

  it('creates an active member with a generated public code', async () => {
    const { staff: created } = await new CreateStaffUseCase(staff, restaurants).execute({
      restaurantId: RESTAURANT,
      displayName: 'Ana Pérez',
    });
    expect(created.active).toBe(true);
    expect(created.avatarUrl).toBeNull();
    expect(PublicCode.isValid(created.publicCode)).toBe(true);
  });

  it('rejects an unknown restaurant with 422 RESTAURANT_NOT_FOUND', async () => {
    await expect(
      new CreateStaffUseCase(staff, restaurants).execute({
        restaurantId: '33333333-3333-4333-8333-333333333333',
        displayName: 'Ana',
      }),
    ).rejects.toMatchObject({ code: 'RESTAURANT_NOT_FOUND', statusCode: 422 });
  });

  it('retries the public code when it collides', async () => {
    await staff.insert({
      restaurantId: RESTAURANT,
      displayName: 'Existing',
      avatarUrl: null,
      publicCode: 'AAAAAAAAAA',
    });
    const codes = ['AAAAAAAAAA', 'AAAAAAAAAA', 'BBBBBBBBBB'];
    const generate = () => PublicCode.parse(codes.shift() ?? 'CCCCCCCCCC');

    const { staff: created } = await new CreateStaffUseCase(staff, restaurants, generate).execute({
      restaurantId: RESTAURANT,
      displayName: 'Ana',
    });
    expect(created.publicCode).toBe('BBBBBBBBBB');
  });

  it('gives up after repeated collisions', async () => {
    await staff.insert({
      restaurantId: RESTAURANT,
      displayName: 'Existing',
      avatarUrl: null,
      publicCode: 'AAAAAAAAAA',
    });
    const always = () => PublicCode.parse('AAAAAAAAAA');
    await expect(
      new CreateStaffUseCase(staff, restaurants, always).execute({
        restaurantId: RESTAURANT,
        displayName: 'Ana',
      }),
    ).rejects.toThrow(/public code/);
  });

  it('updates, deactivates and moves a member, never touching the public code', async () => {
    const { staff: created } = await new CreateStaffUseCase(staff, restaurants).execute({
      restaurantId: RESTAURANT,
      displayName: 'Ana',
    });
    const update = new UpdateStaffUseCase(staff, restaurants);

    const { staff: moved } = await update.execute({
      id: created.id,
      restaurantId: OTHER_RESTAURANT,
      active: false,
    });
    expect(moved.restaurant.id).toBe(OTHER_RESTAURANT);
    expect(moved.active).toBe(false);
    expect(moved.publicCode).toBe(created.publicCode);
  });

  it('update rejects an unknown member (404) and an unknown restaurant (422)', async () => {
    const update = new UpdateStaffUseCase(staff, restaurants);
    await expect(
      update.execute({ id: '44444444-4444-4444-8444-444444444444', displayName: 'x' }),
    ).rejects.toMatchObject({ code: 'STAFF_NOT_FOUND', statusCode: 404 });
    await expect(
      update.execute({
        id: '44444444-4444-4444-8444-444444444444',
        restaurantId: '33333333-3333-4333-8333-333333333333',
      }),
    ).rejects.toMatchObject({ code: 'RESTAURANT_NOT_FOUND', statusCode: 422 });
  });

  it('lists filtered by restaurant and active, by name', async () => {
    const create = new CreateStaffUseCase(staff, restaurants);
    await create.execute({ restaurantId: RESTAURANT, displayName: 'Zoe' });
    const { staff: ana } = await create.execute({ restaurantId: RESTAURANT, displayName: 'Ana' });
    await create.execute({ restaurantId: OTHER_RESTAURANT, displayName: 'Bruno' });
    await new UpdateStaffUseCase(staff, restaurants).execute({ id: ana.id, active: false });

    const list = new ListStaffUseCase(staff);
    expect((await list.execute({})).items.map((s) => s.displayName)).toEqual([
      'Ana',
      'Bruno',
      'Zoe',
    ]);
    expect(
      (await list.execute({ restaurantId: RESTAURANT, active: true })).items.map(
        (s) => s.displayName,
      ),
    ).toEqual(['Zoe']);
  });

  it('by-code hides malformed, unknown and inactive codes as STAFF_NOT_FOUND', async () => {
    const { staff: created } = await new CreateStaffUseCase(staff, restaurants).execute({
      restaurantId: RESTAURANT,
      displayName: 'Ana',
    });
    const byCode = new GetStaffByCodeUseCase(staff);

    expect((await byCode.execute({ publicCode: created.publicCode })).staff.id).toBe(created.id);
    await expect(byCode.execute({ publicCode: 'bad' })).rejects.toMatchObject({
      code: 'STAFF_NOT_FOUND',
    });
    await expect(byCode.execute({ publicCode: 'ZZZZZZZZZZ' })).rejects.toMatchObject({
      statusCode: 404,
    });

    await new UpdateStaffUseCase(staff, restaurants).execute({ id: created.id, active: false });
    await expect(byCode.execute({ publicCode: created.publicCode })).rejects.toMatchObject({
      code: 'STAFF_NOT_FOUND',
    });
  });
});
