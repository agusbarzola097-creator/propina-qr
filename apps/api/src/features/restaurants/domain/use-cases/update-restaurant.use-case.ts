import { RestaurantNotFoundError } from '../restaurant-not-found.error.js';
import type { Restaurant } from '../restaurant.entity.js';
import type { RestaurantRepository } from '../restaurant.repository.js';

export interface UpdateRestaurantInput {
  readonly id: string;
  readonly name?: string;
  readonly address?: string;
}
export interface UpdateRestaurantOutput {
  readonly restaurant: Restaurant;
}

export class UpdateRestaurantUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  async execute(input: UpdateRestaurantInput): Promise<UpdateRestaurantOutput> {
    const { id, ...changes } = input;
    const restaurant = await this.restaurants.update(id, changes);
    if (!restaurant) throw new RestaurantNotFoundError(id);
    return { restaurant };
  }
}
