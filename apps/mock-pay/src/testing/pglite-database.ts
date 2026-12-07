import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { MIGRATIONS_FOLDER } from '../core/database/postgres-database.js';
import type { DatabaseHandle } from '../core/database/database.js';
import * as schema from '../core/database/schema.js';

// A real Postgres engine in WASM running the same committed migrations as production.
export async function createTestDatabase(): Promise<DatabaseHandle> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { db, close: () => client.close() };
}
