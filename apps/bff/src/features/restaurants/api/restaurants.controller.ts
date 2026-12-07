import type { CreateRestaurantBody, Restaurant, UpdateRestaurantBody } from '@propina/bff-contract';
import type { RestaurantRepository } from '../domain/restaurant.repository.js';

export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantRepository) {}

  async list(): Promise<{ items: Restaurant[] }> {
    return { items: await this.restaurants.list() };
  }

  get(id: string): Promise<Restaurant> {
    return this.restaurants.get(id);
  }

  create(body: CreateRestaurantBody): Promise<Restaurant> {
    return this.restaurants.create(body);
  }

  update(id: string, body: UpdateRestaurantBody): Promise<Restaurant> {
    return this.restaurants.update(id, body);
  }
}
