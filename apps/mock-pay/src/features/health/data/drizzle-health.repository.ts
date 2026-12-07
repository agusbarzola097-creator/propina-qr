import { sql } from 'drizzle-orm';
import type { Database } from '../../../core/database/database.js';
import type { HealthProbe } from '../domain/health.repository.js';

export class DrizzleHealthRepository implements HealthProbe {
  constructor(private readonly db: Database) {}

  async pingDatabase(): Promise<void> {
    await this.db.execute(sql`SELECT 1`);
  }
}
