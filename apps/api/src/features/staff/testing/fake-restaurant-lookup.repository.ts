import type { RestaurantLookup } from '../domain/repositories/restaurant-lookup.repository.js';

export class FakeRestaurantLookup implements RestaurantLookup {
  constructor(private readonly known: readonly string[]) {}

  async exists(restaurantId: string): Promise<boolean> {
    return this.known.includes(restaurantId);
  }
}
