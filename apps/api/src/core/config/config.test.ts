import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const validEnv = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/propina',
  INTERNAL_API_TOKEN: 'a-token-with-enough-length',
  SEED_ADMIN_PASSWORD: 'seed-password',
  MOCKPAY_API_URL: 'http://mock-pay:8080',
  MOCKPAY_API_KEY: 'api-key',
  MOCKPAY_WEBHOOK_SECRET: 'webhook-secret',
  WEBHOOK_NOTIFICATION_URL: 'http://bff:8080/webhooks/mock-pay',
  TIP_WEB_PUBLIC_URL: 'http://localhost:3000',
};

describe('loadConfig', () => {
  it('applies defaults for optional values', () => {
    const config = loadConfig(validEnv);
    expect(config.port).toBe(8080);
    expect(config.seedAdminEmail).toBe('admin@example.com');
  });

  it('defaults the reconciliation timings to 60 s and 15 min', () => {
    const config = loadConfig(validEnv);
    expect(config.reconcileIntervalSeconds).toBe(60);
    expect(config.reconcilePendingAfterSeconds).toBe(900);
  });

  it('reads the reconciliation timings from the environment', () => {
    const config = loadConfig({
      ...validEnv,
      RECONCILE_INTERVAL_SECONDS: '5',
      RECONCILE_PENDING_AFTER_SECONDS: '30',
    });
    expect(config.reconcileIntervalSeconds).toBe(5);
    expect(config.reconcilePendingAfterSeconds).toBe(30);
  });

  it.each([
    ['RECONCILE_INTERVAL_SECONDS', '0'],
    ['RECONCILE_INTERVAL_SECONDS', '-1'],
    ['RECONCILE_INTERVAL_SECONDS', '1.5'],
    ['RECONCILE_INTERVAL_SECONDS', 'abc'],
    ['RECONCILE_INTERVAL_SECONDS', '3601'],
    ['RECONCILE_PENDING_AFTER_SECONDS', '0'],
    ['RECONCILE_PENDING_AFTER_SECONDS', '2.5'],
    ['RECONCILE_PENDING_AFTER_SECONDS', '86401'],
  ])('rejects %s=%s', (key, value) => {
    expect(() => loadConfig({ ...validEnv, [key]: value })).toThrow(new RegExp(key));
  });

  it('fails fast when a required value is missing', () => {
    expect(() => loadConfig({ ...validEnv, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  it('rejects a short internal token', () => {
    expect(() => loadConfig({ ...validEnv, INTERNAL_API_TOKEN: 'short' })).toThrow(
      /INTERNAL_API_TOKEN/,
    );
  });

  it('requires the payment provider settings', () => {
    expect(() => loadConfig({ ...validEnv, MOCKPAY_WEBHOOK_SECRET: undefined })).toThrow(
      /MOCKPAY_WEBHOOK_SECRET/,
    );
    expect(() => loadConfig({ ...validEnv, MOCKPAY_API_URL: 'not a url' })).toThrow(
      /MOCKPAY_API_URL/,
    );
  });
});
