import type { NextConfig } from 'next';
import { resolve } from 'node:path';

const nextConfig: NextConfig = {
  output: 'standalone',
  // The traced server must include workspace packages from the repo root.
  outputFileTracingRoot: resolve(import.meta.dirname, '../..'),
  poweredByHeader: false,
  turbopack: {
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'] } },
  },
};

export default nextConfig;
