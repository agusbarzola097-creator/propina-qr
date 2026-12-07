import type { Restaurant } from './restaurant.entity.js';

export interface NewRestaurant {
  readonly name: string;
  readonly address: string;
}

export interface RestaurantChanges {
  readonly name?: string;
  readonly address?: string;
}

export interface RestaurantRepository {
  listByName(): Promise<Restaurant[]>;
  findById(id: string): Promise<Restaurant | null>;
  create(restaurant: NewRestaurant): Promise<Restaurant>;
  update(id: string, changes: RestaurantChanges): Promise<Restaurant | null>;
}
