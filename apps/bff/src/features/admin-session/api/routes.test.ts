import { SESSION_COOKIE_NAME } from '@propina/bff-contract';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { encodeSession, nowInSeconds } from '../../../core/auth/session.js';
import { ADMIN_EMAIL, ADMIN_PASSWORD, IDS, apiAdmin } from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';
import { TEST_INTERNAL_TOKEN, TEST_SESSION_SECRET } from '../../../testing/test-config.js';

let t: TestApp;
beforeEach(async () => {
  t = await startTestApp();
});
afterEach(() => t.close());

const login = (payload: unknown = { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }) =>
  t.app.inject({ method: 'POST', url: '/admin/login', payload: payload as object });

describe('POST /admin/login', () => {
  it('sets a signed HttpOnly session cookie and returns the admin', async () => {
    const response = await login();
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ admin: apiAdmin });
    const setCookie = String(response.headers['set-cookie']);
    expect(setCookie).toMatch(/^pq_session=/);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('Max-Age=28800');
    expect(setCookie).toContain('Secure');
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('drops Secure only when COOKIE_SECURE is off, whatever NODE_ENV says', async () => {
    await t.close();
    t = await startTestApp({ nodeEnv: 'production', cookieSecure: false });
    expect(String((await login()).headers['set-cookie'])).not.toContain('Secure');
  });

  it('calls the api with the internal token and the request id, without an actor', async () => {
    await login();
    const [call] = t.api.requests;
    expect(call?.url).toBe('/v1/admin/auth/verify');
    expect(call?.headers['x-internal-token']).toBe(TEST_INTERNAL_TOKEN);
    expect(call?.headers['x-request-id']).toMatch(/[0-9a-f-]{36}/);
    expect(call?.headers['x-actor-id']).toBeUndefined();
  });

  it('relays the api 401 INVALID_CREDENTIALS without a cookie', async () => {
    const response = await login({ email: ADMIN_EMAIL, password: 'wrong' });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('INVALID_CREDENTIALS');
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('answers 400 VALIDATION_ERROR with details for a body out of schema', async () => {
    const response = await login({ email: ADMIN_EMAIL });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(response.json().error.details[0].path).toBe('password');
    expect(t.api.requests).toHaveLength(0);
  });

  it('answers 415 for a body that is not JSON', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/admin/login',
      headers: { 'content-type': 'text/plain' },
      payload: 'email=a',
    });
    expect(response.statusCode).toBe(415);
    expect(response.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('limits the sixth attempt of one client in a minute, with Retry-After', async () => {
    const attempt = (ip: string) =>
      t.app.inject({
        method: 'POST',
        url: '/admin/login',
        remoteAddress: '10.0.0.1',
        headers: { 'x-forwarded-for': ip },
        payload: { email: ADMIN_EMAIL, password: 'wrong' },
      });
    for (let i = 0; i < 5; i += 1) expect((await attempt('203.0.113.7')).statusCode).toBe(401);
    const limited = await attempt('203.0.113.7');
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe('RATE_LIMITED');
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
    expect((await attempt('203.0.113.8')).statusCode).toBe(401);
  });
});

describe('session on /admin/*', () => {
  it('answers 401 UNAUTHENTICATED without a cookie', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/admin/me' });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('UNAUTHENTICATED');
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it.each([
    ['GET', '/admin/me'],
    ['GET', '/admin/restaurants'],
    ['GET', `/admin/restaurants/${IDS.restaurant}`],
    ['POST', '/admin/restaurants'],
    ['PATCH', `/admin/restaurants/${IDS.restaurant}`],
    ['GET', '/admin/staff'],
    ['GET', `/admin/staff/${IDS.staff}`],
    ['GET', `/admin/staff/${IDS.staff}/qr`],
    ['POST', '/admin/staff'],
    ['PATCH', `/admin/staff/${IDS.staff}`],
    ['GET', '/admin/tips'],
    ['GET', '/admin/summary'],
  ])('%s %s needs a session', async (method, url) => {
    const response = await t.app.inject({ method: method as 'GET', url });
    expect(response.statusCode).toBe(401);
    expect(t.api.requests).toHaveLength(0);
  });

  it('returns the admin from the cookie without calling the api again', async () => {
    const cookie = await t.login();
    const before = t.api.requests.length;
    const response = await t.app.inject({ method: 'GET', url: '/admin/me', headers: { cookie } });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ admin: apiAdmin });
    expect(t.api.requests).toHaveLength(before);
  });

  it('rejects a cookie whose payload was altered', async () => {
    const cookie = decodeURIComponent((await t.login()).split('=').slice(1).join('='));
    const [payload, signature] = cookie.split('.') as [string, string];
    const forged = encodeSession({
      sub: IDS.admin,
      email: 'attacker@example.com',
      role: 'admin',
      exp: nowInSeconds() + 3600,
    });
    expect(forged).not.toBe(payload);
    const response = await t.app.inject({
      method: 'GET',
      url: '/admin/me',
      headers: { cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(`${forged}.${signature}`)}` },
    });
    expect(response.statusCode).toBe(401);
  });

  it('rejects an unsigned cookie', async () => {
    const unsigned = encodeSession({
      sub: IDS.admin,
      email: ADMIN_EMAIL,
      role: 'admin',
      exp: nowInSeconds() + 3600,
    });
    const response = await t.app.inject({
      method: 'GET',
      url: '/admin/me',
      headers: { cookie: `${SESSION_COOKIE_NAME}=${unsigned}` },
    });
    expect(response.statusCode).toBe(401);
  });

  it('rejects a validly signed session that lives longer than the configured TTL', async () => {
    const tooLong = t.app.signCookie(
      encodeSession({
        sub: IDS.admin,
        email: ADMIN_EMAIL,
        role: 'admin',
        exp: nowInSeconds() + 28800 + 60,
      }),
    );
    const response = await t.app.inject({
      method: 'GET',
      url: '/admin/me',
      headers: { cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(tooLong)}` },
    });
    expect(response.statusCode).toBe(401);
  });

  it.each([
    ['a malformed JSON body', 'application/json', '{nope'],
    ['a body that is not JSON', 'text/plain', 'hello'],
    ['a body over the limit', 'application/json', JSON.stringify({ name: 'x'.repeat(20_000) })],
  ])('answers an anonymous POST with %s 401, not 400, 415 or 413', async (_name, type, payload) => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/admin/restaurants',
      headers: { 'content-type': type },
      payload,
    });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a signed-in body over 16 KB with 413 PAYLOAD_TOO_LARGE', async () => {
    const cookie = await t.login();
    const response = await t.app.inject({
      method: 'POST',
      url: '/admin/restaurants',
      headers: { cookie, 'content-type': 'application/json' },
      payload: JSON.stringify({ name: 'x', address: 'y'.repeat(20_000) }),
    });
    expect(response.statusCode).toBe(413);
    expect(response.json().error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects a validly signed but expired session', async () => {
    const expired = t.app.signCookie(
      encodeSession({ sub: IDS.admin, email: ADMIN_EMAIL, role: 'admin', exp: nowInSeconds() - 1 }),
    );
    const response = await t.app.inject({
      method: 'GET',
      url: '/admin/me',
      headers: { cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(expired)}` },
    });
    expect(response.statusCode).toBe(401);
  });

  it('keeps accepting cookies signed with the previous secret after a rotation', async () => {
    const cookie = await t.login();
    await t.close();
    t = await startTestApp({
      sessionSecrets: ['a-new-secret-0123456789-abcdefghi', TEST_SESSION_SECRET],
    });
    const response = await t.app.inject({ method: 'GET', url: '/admin/me', headers: { cookie } });
    expect(response.statusCode).toBe(200);
  });

  it('closes every session when the secret is replaced', async () => {
    const cookie = await t.login();
    await t.close();
    t = await startTestApp({ sessionSecrets: ['a-completely-new-secret-0123456789'] });
    const response = await t.app.inject({ method: 'GET', url: '/admin/me', headers: { cookie } });
    expect(response.statusCode).toBe(401);
  });

  it('stamps the actor on the calls the api receives', async () => {
    const cookie = await t.login();
    await t.app.inject({ method: 'GET', url: '/admin/restaurants', headers: { cookie } });
    const call = t.api.requests.at(-1);
    expect(call?.headers['x-actor-id']).toBe(IDS.admin);
  });
});

describe('Cache-Control on /admin', () => {
  it('is no-store for a percent-encoded admin path too', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/%61dmin/me' });
    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('no-store');
  });
});

describe('POST /admin/logout', () => {
  it('expires the cookie, with or without a session', async () => {
    const response = await t.app.inject({ method: 'POST', url: '/admin/logout' });
    expect(response.statusCode).toBe(204);
    expect(String(response.headers['set-cookie'])).toContain('Max-Age=0');
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('accepts a JSON content type with an empty body', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/admin/logout',
      headers: { 'content-type': 'application/json' },
    });
    expect(response.statusCode).toBe(204);
  });
});
