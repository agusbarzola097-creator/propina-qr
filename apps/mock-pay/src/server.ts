import { buildApp } from './app.js';
import { loadConfig } from './core/config/config.js';
import { createPostgresDatabase } from './core/database/postgres-database.js';

const config = loadConfig();
// The callback only runs after `app` exists: a pool emits errors once it holds connections.
const database = createPostgresDatabase(config.databaseUrl, (error) =>
  app.log.error({ err: error }, 'database pool error'),
);
const { app } = buildApp({ config, db: database.db });

// As PID 1 in a container Node ignores SIGTERM unless handled; closing drains in-flight requests
// and the periodic jobs, then the connection pool.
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
  await database.migrate();
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error({ err: error }, 'startup failed');
  process.exit(1);
}
