import { asc, eq } from 'drizzle-orm';
import type { Database } from '../../../core/database/database.js';
import type { Restaurant } from '../domain/restaurant.entity.js';
import type {
  NewRestaurant,
  RestaurantChanges,
  RestaurantRepository,
} from '../domain/restaurant.repository.js';
import { toRestaurant } from './restaurant.mapper.js';
import { restaurantsTable } from './restaurant.model.js';

export class PgRestaurantRepository implements RestaurantRepository {
  constructor(private readonly db: Database) {}

  async listByName(): Promise<Restaurant[]> {
    const rows = await this.db
      .select()
      .from(restaurantsTable)
      .orderBy(asc(restaurantsTable.name), asc(restaurantsTable.id));
    return rows.map(toRestaurant);
  }

  async findById(id: string): Promise<Restaurant | null> {
    const [row] = await this.db.select().from(restaurantsTable).where(eq(restaurantsTable.id, id));
    return row ? toRestaurant(row) : null;
  }

  async create(restaurant: NewRestaurant): Promise<Restaurant> {
    const [row] = await this.db.insert(restaurantsTable).values(restaurant).returning();
    if (!row) throw new Error('insert into restaurants returned no row');
    return toRestaurant(row);
  }

  async update(id: string, changes: RestaurantChanges): Promise<Restaurant | null> {
    const [row] = await this.db
      .update(restaurantsTable)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(restaurantsTable.id, id))
      .returning();
    return row ? toRestaurant(row) : null;
  }
}
