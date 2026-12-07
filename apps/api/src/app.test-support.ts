import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import {
  createTestDatabase,
  type TestDatabase,
} from './core/database/pglite-test-database.test-support.js';
import { seedDatabase } from './seed-database.js';

export const TEST_INTERNAL_TOKEN = 'test-internal-token-0123456789';
export const TEST_ADMIN_EMAIL = 'admin@example.com';
export const TEST_ADMIN_PASSWORD = 'seed-password-for-tests';

export const authHeaders = { 'x-internal-token': TEST_INTERNAL_TOKEN };

export interface TestApp {
  readonly app: FastifyInstance;
  readonly database: TestDatabase;
  /** Truncates every table; with `seed`, loads the seed data again. */
  reset(options?: { seed?: boolean }): Promise<void>;
  close(): Promise<void>;
}

export async function createTestApp(): Promise<TestApp> {
  const database = await createTestDatabase();
  const app = buildApp({
    config: { logLevel: 'silent', internalApiToken: TEST_INTERNAL_TOKEN },
    db: database.db,
  });
  await app.ready();
  return {
    app,
    database,
    reset: async (options) => {
      await database.reset();
      if (options?.seed) {
        await seedDatabase(database.db, {
          adminEmail: TEST_ADMIN_EMAIL,
          adminPassword: TEST_ADMIN_PASSWORD,
        });
      }
    },
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
