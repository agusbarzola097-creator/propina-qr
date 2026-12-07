import { buildApp } from './app.js';
import { loadConfig } from './core/config/config.js';

const config = loadConfig();
const app = buildApp(config);

// As PID 1 in a container Node ignores SIGTERM unless handled; closing drains in-flight requests.
let shuttingDown = false;
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    app.close().then(
      () => process.exit(0),
      (error: unknown) => {
        app.log.error(error);
        process.exit(1);
      },
    );
  });
}

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
