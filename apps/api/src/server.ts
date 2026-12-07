import { buildApp } from './app.js';
import { loadConfig } from './core/config/config.js';
import { connectDatabase } from './core/database/database.js';
import { seedDatabase } from './seed-database.js';

const config = loadConfig();
// The callback only runs once connections exist, by which time `app` is built.
const database = connectDatabase(config.databaseUrl, (error) =>
  app.log.error({ err: error }, 'idle database client error'),
);
const app = buildApp({ config, db: database.db });

// As PID 1 in a container Node ignores SIGTERM unless handled; closing drains in-flight requests.
let shuttingDown = false;
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    app
      .close()
      .then(() => database.close())
      .then(
        () => process.exit(0),
        (error: unknown) => {
          app.log.error({ err: error }, 'shutdown failed');
          process.exit(1);
        },
      );
  });
}

try {
  // A failed migration ends the process before listen, so the healthcheck never passes
  // and the previous deploy stays active.
  await database.runMigrations();
  const seeded = await seedDatabase(database.db, {
    adminEmail: config.seedAdminEmail,
    adminPassword: config.seedAdminPassword,
  });
  app.log.info({ seeded }, 'database ready');
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error({ err: error }, 'startup failed');
  process.exit(1);
}
