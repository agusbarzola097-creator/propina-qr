import type { Database } from './database.js';

// Several reads that must agree (a page and its total, a summary's three aggregates) run in
// one REPEATABLE READ snapshot; a write committed in between cannot show up in only some of them.
export function readSnapshot<T>(
  db: Database,
  reads: (snapshot: Database) => Promise<T>,
): Promise<T> {
  return db.transaction(reads, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}
