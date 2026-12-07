import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/features/*/data/models/*.model.ts',
  out: './drizzle',
});
