import { byNameThenId } from '../../../../shared/text/by-name-then-id.js';
import type { Restaurant } from '../restaurant.entity.js';
import type { RestaurantRepository } from '../restaurant.repository.js';

export interface ListRestaurantsOutput {
  readonly items: readonly Restaurant[];
}

export class ListRestaurantsUseCase {
  constructor(private readonly restaurants: RestaurantRepository) {}

  async execute(): Promise<ListRestaurantsOutput> {
    const items = await this.restaurants.list();
    return {
      items: [...items].sort(
        byNameThenId(
          (r) => r.name,
          (r) => r.id,
        ),
      ),
    };
  }
}
