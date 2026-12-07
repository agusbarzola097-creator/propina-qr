import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import type { DatabaseHandle } from './database.js';
import * as schema from './schema.js';

export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../../drizzle', import.meta.url));

export interface PostgresHandle extends DatabaseHandle {
  migrate(): Promise<void>;
}

export function createPostgresDatabase(
  connectionString: string,
  onPoolError: (error: Error) => void,
): PostgresHandle {
  const pool = new pg.Pool({ connectionString });
  // An idle client dropping must not take the process down.
  pool.on('error', onPoolError);
  const db = drizzle(pool, { schema });
  return {
    db,
    migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => pool.end(),
  };
}
