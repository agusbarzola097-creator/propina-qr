import type { AppConfig } from '../core/config/config.js';

export const TEST_INTERNAL_TOKEN = 'test-internal-token-0123456789-abcdef';
export const TEST_SESSION_SECRET = 'test-session-secret-0123456789-abcdef';
export const TEST_TIP_WEB_URL = 'https://tip.example.test';
export const TEST_CORS_ORIGINS = ['https://tip.example.test', 'https://backoffice.example.test'];

export function buildTestConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    port: 0,
    host: '127.0.0.1',
    nodeEnv: 'test',
    logLevel: 'silent',
    apiInternalUrl: 'http://127.0.0.1:1',
    internalApiToken: TEST_INTERNAL_TOKEN,
    sessionSecrets: [TEST_SESSION_SECRET],
    sessionTtlSeconds: 28800,
    corsOrigins: TEST_CORS_ORIGINS,
    tipWebPublicUrl: TEST_TIP_WEB_URL,
    trustProxyHops: 1,
    cookieSecure: true,
    ...overrides,
  };
}
