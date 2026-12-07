import { RestaurantNotFoundError } from '../restaurant-not-found.error.js';
import type { Restaurant } from '../restaurant.entity.js';
import type { RestaurantRepository } from '../restaurant.repository.js';

export interface GetRestaurantInput {
  readonly id: string;
}
export interface GetRestaurantOutput {
  readonly restaurant: Restaurant;
}

export class GetRestaurantUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  async execute(input: GetRestaurantInput): Promise<GetRestaurantOutput> {
    const restaurant = await this.restaurants.findById(input.id);
    if (!restaurant) throw new RestaurantNotFoundError(input.id);
    return { restaurant };
  }
}
