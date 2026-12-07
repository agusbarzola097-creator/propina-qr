import { Writable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiError } from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';
import { TEST_INTERNAL_TOKEN } from '../../../testing/test-config.js';

let t: TestApp;
beforeEach(async () => {
  t = await startTestApp();
});
afterEach(() => t.close());

const SIGNATURE = 'a1b2c3d4e5f6'.repeat(5);
// Odd spacing, key order and non-ASCII: any parse and re-serialise would change these bytes.
const RAW_BODY = Buffer.from(
  '{ "id":"evt_1",\n  "data" : {"external_reference":"x", "note":"ñandú 🎉"} }  \n',
  'utf8',
);

const post = (payload: Buffer | string, headers: Record<string, string> = {}) =>
  t.app.inject({
    method: 'POST',
    url: '/webhooks/mock-pay',
    headers: { 'content-type': 'application/json', 'x-mockpay-signature': SIGNATURE, ...headers },
    payload,
  });

describe('POST /webhooks/mock-pay', () => {
  it('forwards the body byte for byte with the content type and the signature as they came', async () => {
    const response = await post(RAW_BODY, { 'content-type': 'application/json; charset=utf-8' });
    expect(response.statusCode).toBe(204);
    const call = t.api.requests[0];
    expect(call?.url).toBe('/webhooks/mock-pay');
    expect(call?.body.equals(RAW_BODY)).toBe(true);
    expect(call?.headers['content-type']).toBe('application/json; charset=utf-8');
    expect(call?.headers['x-mockpay-signature']).toBe(SIGNATURE);
    expect(call?.headers['x-internal-token']).toBe(TEST_INTERNAL_TOKEN);
    expect(call?.headers['x-request-id']).toBeDefined();
  });

  it('does not forward any other header of the caller', async () => {
    await post(RAW_BODY, {
      cookie: 'a=b',
      authorization: 'Bearer x',
      'x-forwarded-for': '1.2.3.4',
    });
    const headers = t.api.requests[0]?.headers;
    expect(headers?.cookie).toBeUndefined();
    expect(headers?.authorization).toBeUndefined();
    expect(headers?.['x-forwarded-for']).toBeUndefined();
  });

  it('forwards a body that is not valid JSON without judging it', async () => {
    await post('not json at all');
    expect(t.api.requests[0]?.body.toString()).toBe('not json at all');
  });

  it.each([
    [401, apiError('INVALID_SIGNATURE')],
    [400, apiError('INVALID_PAYLOAD')],
    [404, apiError('TIP_NOT_FOUND')],
    [409, apiError('PAYMENT_MISMATCH')],
    [401, apiError('UNAUTHORIZED_CALLER')],
    [500, apiError('INTERNAL_ERROR')],
  ])('returns the api answer untranslated: %i %j', async (status, body) => {
    t.api.on('POST /webhooks/mock-pay', { status, body });
    const response = await post(RAW_BODY);
    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual(body);
    expect(response.headers['content-type']).toContain('application/json');
  });

  it('answers 502 UPSTREAM_UNAVAILABLE when the api is unreachable, so mock-pay retries', async () => {
    await t.api.close();
    const response = await post(RAW_BODY);
    expect(response.statusCode).toBe(502);
    expect(response.json().error.code).toBe('UPSTREAM_UNAVAILABLE');
  });

  it.each([
    ['text/plain', 'x'],
    ['application/x-www-form-urlencoded', 'a=b'],
  ])('answers 415 for %s', async (contentType, payload) => {
    const response = await post(payload, { 'content-type': contentType });
    expect(response.statusCode).toBe(415);
    expect(response.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(t.api.requests).toHaveLength(0);
  });

  it('answers 415 without a body or a content type', async () => {
    const response = await t.app.inject({ method: 'POST', url: '/webhooks/mock-pay' });
    expect(response.statusCode).toBe(415);
  });

  it('rejects a body over 64 KB with 413 and forwards nothing', async () => {
    const response = await post(Buffer.alloc(64 * 1024 + 1, 0x61));
    expect(response.statusCode).toBe(413);
    expect(t.api.requests).toHaveLength(0);
  });

  it('accepts a body of exactly 64 KB', async () => {
    expect((await post(Buffer.alloc(64 * 1024, 0x61))).statusCode).toBe(204);
  });

  it('is not rate limited', async () => {
    for (let i = 0; i < 320; i += 1) {
      expect((await post(RAW_BODY)).statusCode).toBe(204);
    }
  });

  it('does not change how the rest of the bff reads JSON', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/admin/login',
      payload: { email: 'a@b.c', password: 'x' },
    });
    expect(response.statusCode).toBe(401);
  });

  it('logs an error, and still relays the answer, when the api rejects the internal token', async () => {
    const lines: string[] = [];
    await t.close();
    t = await startTestApp(
      { logLevel: 'error' },
      new Writable({
        write(chunk: Buffer, _encoding, done) {
          lines.push(chunk.toString('utf8'));
          done();
        },
      }),
    );
    t.api.on('POST /webhooks/mock-pay', { status: 401, body: apiError('UNAUTHORIZED_CALLER') });
    const response = await post(RAW_BODY);
    expect(response.statusCode).toBe(401);
    expect(lines.join('')).toContain('INTERNAL_API_TOKEN');
  });

  it('does not answer with CORS headers, even for an allowed origin', async () => {
    const response = await post(RAW_BODY, { origin: 'https://tip.example.test' });
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    const preflight = await t.app.inject({
      method: 'OPTIONS',
      url: '/webhooks/mock-pay',
      headers: {
        origin: 'https://tip.example.test',
        'access-control-request-method': 'POST',
      },
    });
    expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('keeps CORS off for a percent-encoded path to the webhook', async () => {
    const preflight = await t.app.inject({
      method: 'OPTIONS',
      url: '/%77ebhooks/mock-pay',
      headers: {
        origin: 'https://tip.example.test',
        'access-control-request-method': 'POST',
      },
    });
    expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
  });
});
