import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const validEnv = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/propina',
  INTERNAL_API_TOKEN: 'a-token-with-enough-length',
  SEED_ADMIN_PASSWORD: 'seed-password',
};

describe('loadConfig', () => {
  it('applies defaults for optional values', () => {
    const config = loadConfig(validEnv);
    expect(config.port).toBe(8080);
    expect(config.seedAdminEmail).toBe('admin@example.com');
  });

  it('fails fast when a required value is missing', () => {
    expect(() => loadConfig({ ...validEnv, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  it('rejects a short internal token', () => {
    expect(() => loadConfig({ ...validEnv, INTERNAL_API_TOKEN: 'short' })).toThrow(
      /INTERNAL_API_TOKEN/,
    );
  });
});
