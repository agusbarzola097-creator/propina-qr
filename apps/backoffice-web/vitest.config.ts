import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // tsconfig keeps `jsx: preserve` for Next; tests that import a .tsx need it compiled.
  oxc: { jsx: { runtime: 'automatic' } },
});
