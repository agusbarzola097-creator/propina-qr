import type { Restaurant } from '../restaurant.entity.js';
import type { RestaurantRepository } from '../restaurant.repository.js';

export interface ListRestaurantsOutput {
  readonly items: readonly Restaurant[];
}

export class ListRestaurantsUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  async execute(): Promise<ListRestaurantsOutput> {
    return { items: await this.restaurants.listByName() };
  }
}
