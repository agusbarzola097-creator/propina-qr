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
    '/login#x',
    '/\t/evil.com',
    '/\n/evil.com',
    '/\r/evil.com',
    '/\t\t//evil.com',
    '\t/evil.com',
    ' /evil.com',
    '/a\\b',
    '/%09/evil.com',
    '/%0a/evil.com',
    '/%0D/evil.com',
    '/%2F/evil.com',
    '/%2f%2fevil.com',
    '/%5Cevil.com',
    '/%5cevil.com',
  ])('drops %j', (value) => {
    expect(safeReturnPath(value)).toBeUndefined();
  });

  it('keeps a path with encoded characters that stay on the site', () => {
    expect(safeReturnPath('/personal/a%20b?x=%2F')).toBe('/personal/a%20b?x=%2F');
  });

  it('keeps a value that does not decode, since it stays a path', () => {
    expect(safeReturnPath('/a%E0%A4%A')).toBe('/a%E0%A4%A');
  });

  it.each([
    '/.//evil.com',
    '/..//evil.com',
    '/a/../..//evil.com',
    '/%2E//evil.com',
    '/.%2F%2Fevil.com',
  ])('drops %s, whose dot segments resolve to another site', (value) => {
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
