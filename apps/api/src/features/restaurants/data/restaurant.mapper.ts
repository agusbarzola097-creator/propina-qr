import type { Restaurant } from '../domain/restaurant.entity.js';
import type { restaurantsTable } from './restaurant.model.js';

type RestaurantRow = typeof restaurantsTable.$inferSelect;

export function toRestaurant(row: RestaurantRow): Restaurant {
  return { id: row.id, name: row.name, address: row.address, createdAt: row.createdAt };
}
