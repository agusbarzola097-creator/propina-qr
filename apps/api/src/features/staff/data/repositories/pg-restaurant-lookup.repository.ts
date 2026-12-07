import { eq } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import { restaurantsTable } from '../../../restaurants/data/restaurant.model.js';
import type { RestaurantLookup } from '../../domain/repositories/restaurant-lookup.repository.js';

export class PgRestaurantLookup implements RestaurantLookup {
  constructor(private readonly db: Database) {}

  async exists(restaurantId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: restaurantsTable.id })
      .from(restaurantsTable)
      .where(eq(restaurantsTable.id, restaurantId))
      .limit(1);
    return rows.length > 0;
  }
}
