import { describe, expect, it } from 'vitest';
import { hasSessionCookie, loginHref, safeReturnPath } from './login-href';

describe('safeReturnPath', () => {
  it('keeps a local path with its query', () => {
    expect(safeReturnPath('/propinas?local=1&pagina=2')).toBe('/propinas?local=1&pagina=2');
  });

  it.each([
    '//evil.com',
    '/' + String.fromCharCode(92) + 'evil.com',
    'https://evil.com',
    '',
    '/login',
    '/login?motivo=x',
  ])('drops %j', (value) => {
    expect(safeReturnPath(value)).toBeUndefined();
  });

  it('drops a missing value', () => {
    expect(safeReturnPath(null)).toBeUndefined();
    expect(safeReturnPath(undefined)).toBeUndefined();
  });
});

describe('loginHref', () => {
  it('is the bare login path with no options', () => {
    expect(loginHref()).toBe('/login');
  });

  it('carries the expired reason and the return path', () => {
    expect(loginHref({ expired: true, returnTo: '/propinas?estado=aprobada' })).toBe(
      '/login?motivo=sesion-vencida&volver=%2Fpropinas%3Festado%3Daprobada',
    );
  });

  it('ignores an unsafe return path', () => {
    expect(loginHref({ returnTo: '//evil.com' })).toBe('/login');
  });
});

describe('hasSessionCookie', () => {
  it('finds the session cookie among others', () => {
    expect(hasSessionCookie(['theme', 'pq_session'])).toBe(true);
    expect(hasSessionCookie(['theme'])).toBe(false);
  });
});
