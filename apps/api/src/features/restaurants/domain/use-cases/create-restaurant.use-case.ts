import type { Restaurant } from '../restaurant.entity.js';
import type { RestaurantRepository } from '../restaurant.repository.js';

export interface CreateRestaurantInput {
  readonly name: string;
  readonly address: string;
}
export interface CreateRestaurantOutput {
  readonly restaurant: Restaurant;
}

export class CreateRestaurantUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  async execute(input: CreateRestaurantInput): Promise<CreateRestaurantOutput> {
    const restaurant = await this.restaurants.create({ name: input.name, address: input.address });
    return { restaurant };
  }
}
