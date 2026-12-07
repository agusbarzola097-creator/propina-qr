import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const required = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/mockpay',
  MOCKPAY_API_KEY: 'key',
  MOCKPAY_WEBHOOK_SECRET: 'secret',
  MOCKPAY_PUBLIC_URL: 'http://localhost:8082/',
};

describe('loadConfig', () => {
  it('applies the documented defaults', () => {
    const config = loadConfig(required);
    expect(config).toMatchObject({
      paymentTtlSeconds: 900,
      webhookDuplicate: false,
      webhookDelaySeconds: 0,
      panelPassword: '',
      publicUrl: 'http://localhost:8082',
    });
  });

  it('reads the test modes', () => {
    const config = loadConfig({
      ...required,
      MOCKPAY_WEBHOOK_DUPLICATE: 'true',
      MOCKPAY_WEBHOOK_DELAY_SECONDS: '30',
    });
    expect(config.webhookDuplicate).toBe(true);
    expect(config.webhookDelaySeconds).toBe(30);
  });

  it('fails fast when a required variable is missing', () => {
    expect(() => loadConfig({ ...required, MOCKPAY_API_KEY: undefined })).toThrow(
      /Invalid configuration/,
    );
  });
});
