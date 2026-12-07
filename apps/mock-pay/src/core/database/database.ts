import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

// node-postgres in production and PGlite in tests both satisfy this. Each feature owns its tables
// and queries with the builders, so no schema is registered here.
export type Database = PgDatabase<PgQueryResultHKT>;

export interface DatabaseHandle {
  readonly db: Database;
  close(): Promise<void>;
}
