import { beforeEach, describe, expect, it } from 'vitest';
import { FakeRestaurantRepository } from '../../testing/fake-restaurant.repository.js';
import { CreateRestaurantUseCase } from './create-restaurant.use-case.js';
import { GetRestaurantUseCase } from './get-restaurant.use-case.js';
import { ListRestaurantsUseCase } from './list-restaurants.use-case.js';
import { UpdateRestaurantUseCase } from './update-restaurant.use-case.js';

describe('restaurant use-cases', () => {
  let repository: FakeRestaurantRepository;

  beforeEach(() => {
    repository = new FakeRestaurantRepository();
  });

  it('creates, gets and lists by name', async () => {
    const { restaurant: b } = await new CreateRestaurantUseCase(repository).execute({
      name: 'Bar Sur',
      address: 'Calle 2',
    });
    await new CreateRestaurantUseCase(repository).execute({
      name: 'Bar Central',
      address: 'Calle 1',
    });

    const got = await new GetRestaurantUseCase(repository).execute({ id: b.id });
    expect(got.restaurant.name).toBe('Bar Sur');

    const { items } = await new ListRestaurantsUseCase(repository).execute();
    expect(items.map((r) => r.name)).toEqual(['Bar Central', 'Bar Sur']);
  });

  it('throws RESTAURANT_NOT_FOUND for an unknown id on get and update', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    await expect(new GetRestaurantUseCase(repository).execute({ id })).rejects.toMatchObject({
      code: 'RESTAURANT_NOT_FOUND',
      statusCode: 404,
    });
    await expect(
      new UpdateRestaurantUseCase(repository).execute({ id, name: 'x' }),
    ).rejects.toMatchObject({ code: 'RESTAURANT_NOT_FOUND' });
  });

  it('updates only the given fields', async () => {
    const { restaurant } = await new CreateRestaurantUseCase(repository).execute({
      name: 'Bar Central',
      address: 'Calle 1',
    });
    const updated = await new UpdateRestaurantUseCase(repository).execute({
      id: restaurant.id,
      address: 'Calle 9',
    });
    expect(updated.restaurant).toMatchObject({ name: 'Bar Central', address: 'Calle 9' });
  });
});
