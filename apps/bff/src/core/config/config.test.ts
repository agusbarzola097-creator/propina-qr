import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const VALID_ENV = {
  API_INTERNAL_URL: 'http://api.internal:8080/',
  INTERNAL_API_TOKEN: 'internal-token-0123456789-abcdefghij',
  SESSION_SECRET: 'new-secret-0123456789-abcdefghijk, old-secret-0123456789-abcdefghijk',
  CORS_ORIGINS: 'https://tip.example.test,https://backoffice.example.test',
  TIP_WEB_PUBLIC_URL: 'https://tip.example.test/',
};

describe('loadConfig', () => {
  it('reads the bff variables with the documented defaults', () => {
    const config = loadConfig(VALID_ENV);
    expect(config).toMatchObject({
      port: 8080,
      apiInternalUrl: 'http://api.internal:8080',
      tipWebPublicUrl: 'https://tip.example.test',
      sessionTtlSeconds: 28800,
      trustProxyHops: 1,
      cookieSecure: true,
      sessionSecrets: ['new-secret-0123456789-abcdefghijk', 'old-secret-0123456789-abcdefghijk'],
      corsOrigins: ['https://tip.example.test', 'https://backoffice.example.test'],
    });
  });

  it.each([
    'API_INTERNAL_URL',
    'INTERNAL_API_TOKEN',
    'SESSION_SECRET',
    'CORS_ORIGINS',
    'TIP_WEB_PUBLIC_URL',
  ])('fails to start without %s', (name) => {
    const env: NodeJS.ProcessEnv = { ...VALID_ENV };
    delete env[name];
    expect(() => loadConfig(env)).toThrow(name);
  });

  it('rejects a session secret that is too short', () => {
    expect(() => loadConfig({ ...VALID_ENV, SESSION_SECRET: 'short' })).toThrow('SESSION_SECRET');
  });

  it('rejects a secret under 32 characters, for the session and for the internal token', () => {
    const short = 'x'.repeat(31);
    expect(() => loadConfig({ ...VALID_ENV, SESSION_SECRET: short })).toThrow('SESSION_SECRET');
    expect(() => loadConfig({ ...VALID_ENV, INTERNAL_API_TOKEN: short })).toThrow(
      'INTERNAL_API_TOKEN',
    );
  });

  it.each([
    'https://tip.example.test/',
    'https://tip.example.test/app',
    'tip.example.test',
    'ftp://x.test',
    '*',
  ])('rejects %s as a CORS origin', (origin) => {
    expect(() => loadConfig({ ...VALID_ENV, CORS_ORIGINS: origin })).toThrow('CORS_ORIGINS');
  });

  it('accepts an origin with a port', () => {
    const config = loadConfig({ ...VALID_ENV, CORS_ORIGINS: 'http://localhost:3000' });
    expect(config.corsOrigins).toEqual(['http://localhost:3000']);
  });

  it('caps the session lifetime at 24 hours', () => {
    expect(loadConfig({ ...VALID_ENV, SESSION_TTL_SECONDS: '86400' }).sessionTtlSeconds).toBe(
      86400,
    );
    expect(() => loadConfig({ ...VALID_ENV, SESSION_TTL_SECONDS: '86401' })).toThrow(
      'SESSION_TTL_SECONDS',
    );
  });

  it('reads COOKIE_SECURE as a boolean that defaults to true', () => {
    expect(loadConfig({ ...VALID_ENV, COOKIE_SECURE: 'false' }).cookieSecure).toBe(false);
    expect(() => loadConfig({ ...VALID_ENV, COOKIE_SECURE: 'no' })).toThrow('COOKIE_SECURE');
  });
});
