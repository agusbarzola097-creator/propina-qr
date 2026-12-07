import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { MIGRATIONS_FOLDER, type Database } from './database.js';

export interface TestDatabase {
  readonly db: Database;
  reset(): Promise<void>;
  close(): Promise<void>;
}

const API_TABLES = ['payment_events', 'tips', 'staff', 'restaurants', 'admin_users'];

// A real Postgres engine (WASM) running the same committed migrations as production.
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return {
    db,
    reset: async () => {
      await client.exec(`TRUNCATE ${API_TABLES.join(', ')} CASCADE`);
    },
    close: () => client.close(),
  };
}
