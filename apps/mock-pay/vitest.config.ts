import { defineConfig } from 'vitest/config';

export default defineConfig({
  // PGlite boots a WASM Postgres and runs the migrations before a file's first test.
  test: { hookTimeout: 60_000, testTimeout: 20_000 },
});
