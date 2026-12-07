import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import type { DatabaseHandle } from './database.js';

// Bounds that turn a stuck database into an error (and /health into a 503) instead of a hang.
const CONNECTION_TIMEOUT_MS = 3000;
const STATEMENT_TIMEOUT_MS = 5000;

export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../../drizzle', import.meta.url));

export interface PostgresHandle extends DatabaseHandle {
  migrate(): Promise<void>;
}

export function createPostgresDatabase(
  connectionString: string,
  onPoolError: (error: Error) => void,
): PostgresHandle {
  const pool = new pg.Pool({
    connectionString,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    // The server aborts a slow statement; the client gives up on one that gets no answer at all
    // (a frozen or unreachable server never reaches its own timeout).
    statement_timeout: STATEMENT_TIMEOUT_MS,
    query_timeout: STATEMENT_TIMEOUT_MS,
  });
  // An idle client dropping must not take the process down.
  pool.on('error', onPoolError);
  const db = drizzle(pool);
  return {
    db,
    migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => pool.end(),
  };
}
