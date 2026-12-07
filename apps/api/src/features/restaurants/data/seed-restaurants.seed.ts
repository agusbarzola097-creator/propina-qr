import type { Database } from '../../../core/database/database.js';
import { SEED_RESTAURANTS } from '../domain/seed-restaurants.reference.js';
import { restaurantsTable } from './restaurant.model.js';

export async function seedRestaurants(db: Database): Promise<void> {
  await db
    .insert(restaurantsTable)
    .values([...SEED_RESTAURANTS])
    .onConflictDoNothing();
}
