import js from '@eslint/js';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const BFF_CONTRACT = '@propina/bff-contract';

export const baseConfig = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { unicorn },
    rules: {
      'unicorn/filename-case': ['error', { case: 'kebabCase' }],
    },
  },
  {
    files: ['scripts/**', 'packages/**', '**/*.config.{js,mjs,ts}'],
    languageOptions: { globals: globals.node },
  },
];

const scoped = (files, configs) => configs.map((config) => ({ ...config, files }));

export const serviceConfig = (files) =>
  scoped(files, [
    {
      languageOptions: { globals: globals.node },
      rules: { 'no-console': 'error' },
    },
  ]);

export const frontendConfig = (files, rootDir) =>
  scoped(files, [
    ...nextCoreWebVitals,
    { languageOptions: { globals: globals.browser }, settings: { next: { rootDir } } },
  ]);

// ADR 0001: npm hoists every workspace into node_modules, so only lint keeps api and
// mock-pay from reaching the BFF contract.
export const noBffContract = (files) =>
  scoped(files, [
    {
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [BFF_CONTRACT, `${BFF_CONTRACT}/*`, '**/packages/bff-contract/**'],
                message:
                  'api y mock-pay no importan bff-contract: el contrato bff-api se escribe de cada lado (architecture.md, Monorepo).',
              },
            ],
          },
        ],
      },
    },
  ]);
