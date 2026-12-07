import { defineConfig } from 'vitest/config';

// Each database test file boots its own PGlite (WASM Postgres) and applies the migrations;
// starting many at once on a loaded machine can exceed the 10 s default.
export default defineConfig({
  test: { hookTimeout: 60_000, testTimeout: 30_000, maxWorkers: 4 },
});
