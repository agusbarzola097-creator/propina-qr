import { sql } from 'drizzle-orm';
import type { Database } from '../../../core/database/database.js';
import type { DatabaseHealthRepository } from '../domain/database-health.repository.js';

export class PgDatabaseHealthRepository implements DatabaseHealthRepository {
  constructor(private readonly db: Database) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`SELECT 1`);
  }
}
