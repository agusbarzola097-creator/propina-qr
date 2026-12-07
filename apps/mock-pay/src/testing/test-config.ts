import type { AppConfig } from '../core/config/config.js';

export const TEST_API_KEY = 'test-api-key';
export const TEST_WEBHOOK_SECRET = 'test-webhook-secret';

export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    port: 0,
    host: '127.0.0.1',
    nodeEnv: 'test',
    logLevel: 'silent',
    databaseUrl: 'unused',
    apiKey: TEST_API_KEY,
    webhookSecret: TEST_WEBHOOK_SECRET,
    publicUrl: 'http://mock-pay.test',
    paymentTtlSeconds: 900,
    webhookDuplicate: false,
    webhookDelaySeconds: 0,
    panelPassword: '',
    ...overrides,
  };
}
