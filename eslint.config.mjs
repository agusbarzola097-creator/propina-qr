import { baseConfig, frontendConfig, serviceConfig, noBffContract } from '@propina/config/eslint';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/.next/**',
      '**/node_modules/**',
      '**/next-env.d.ts',
      'e2e/playwright-report/**',
      'e2e/test-results/**',
    ],
  },
  ...baseConfig,
  ...serviceConfig(['apps/bff/**', 'apps/api/**', 'apps/mock-pay/**']),
  ...noBffContract(['apps/api/**', 'apps/mock-pay/**']),
  ...frontendConfig(
    ['apps/tip-web/**', 'apps/backoffice-web/**'],
    ['apps/tip-web', 'apps/backoffice-web'],
  ),
];
