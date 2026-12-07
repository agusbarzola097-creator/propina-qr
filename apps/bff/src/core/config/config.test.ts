import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const VALID_ENV = {
  API_INTERNAL_URL: 'http://api.internal:8080/',
  INTERNAL_API_TOKEN: 'internal-token-0123456789',
  SESSION_SECRET: 'new-secret-0123456789, old-secret-0123456789',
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
      sessionSecrets: ['new-secret-0123456789', 'old-secret-0123456789'],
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
});
