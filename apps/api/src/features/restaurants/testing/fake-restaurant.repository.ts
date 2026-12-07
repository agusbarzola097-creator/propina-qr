import { randomUUID } from 'node:crypto';
import type { Restaurant } from '../domain/restaurant.entity.js';
import type {
  NewRestaurant,
  RestaurantChanges,
  RestaurantRepository,
} from '../domain/restaurant.repository.js';

export class FakeRestaurantRepository implements RestaurantRepository {
  readonly items = new Map<string, Restaurant>();

  async list(): Promise<Restaurant[]> {
    return [...this.items.values()];
  }

  async findById(id: string): Promise<Restaurant | null> {
    return this.items.get(id) ?? null;
  }

  async create(restaurant: NewRestaurant): Promise<Restaurant> {
    const created = { id: randomUUID(), createdAt: new Date(), ...restaurant };
    this.items.set(created.id, created);
    return created;
  }

  async update(id: string, changes: RestaurantChanges): Promise<Restaurant | null> {
    const current = this.items.get(id);
    if (!current) return null;
    const updated = { ...current, ...changes };
    this.items.set(id, updated);
    return updated;
  }
}
