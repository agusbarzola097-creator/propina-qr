import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';

// Repositories depend on the driver-agnostic base class, so node-postgres in
// production and PGlite in tests are interchangeable.
export type Database = PgDatabase<PgQueryResultHKT>;

export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../../drizzle', import.meta.url));

export interface DatabaseConnection {
  readonly db: Database;
  runMigrations(): Promise<void>;
  close(): Promise<void>;
}

const CONNECTION_TIMEOUT_MS = 3_000;
const STATEMENT_TIMEOUT_MS = 10_000;

export function connectDatabase(
  databaseUrl: string,
  onPoolError: (error: Error) => void,
): DatabaseConnection {
  const pool = new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    statement_timeout: STATEMENT_TIMEOUT_MS,
  });
  // An idle client that dies (a Postgres restart) emits 'error' on the pool; without a
  // listener it is an uncaught exception and ends the process.
  pool.on('error', onPoolError);
  const db = drizzle(pool);
  return {
    db,
    runMigrations: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => pool.end(),
  };
}
