import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  IDS,
  PUBLIC_CODE,
  UNKNOWN_PUBLIC_CODE,
  apiCreatedTip,
  apiError,
  apiTipResult,
} from '../../../testing/api-fixtures.js';
import { startTestApp, type TestApp } from '../../../testing/test-app.js';
import { TEST_INTERNAL_TOKEN } from '../../../testing/test-config.js';

let t: TestApp;
beforeEach(async () => {
  t = await startTestApp();
});
afterEach(() => t.close());

const createTip = (payload: object, key: string | null = IDS.idempotencyKey, ip = '203.0.113.7') =>
  t.app.inject({
    method: 'POST',
    url: '/tip/tips',
    remoteAddress: '10.0.0.1',
    headers: { 'x-forwarded-for': ip, ...(key ? { 'idempotency-key': key } : {}) },
    payload,
  });
const rawGet = async (path: string): Promise<{ status: number; body: string }> => {
  await t.app.listen({ port: 0, host: '127.0.0.1' });
  const { port } = t.app.server.address() as AddressInfo;
  return new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port, path }, (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(chunk));
      response.on('end', () =>
        resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    })
      .on('error', reject)
      .end();
  });
};
const validTip = { publicCode: PUBLIC_CODE, amountCents: 200000 };

describe('GET /tip/staff/{publicCode}', () => {
  it('adds the initials to what the api sends', async () => {
    const response = await t.app.inject({ method: 'GET', url: `/tip/staff/${PUBLIC_CODE}` });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      publicCode: PUBLIC_CODE,
      initials: 'AP',
      currency: 'ARS',
    });
    expect(t.api.requests[0]?.url).toBe(`/v1/staff/by-code/${PUBLIC_CODE}`);
    expect(t.api.requests[0]?.headers['x-internal-token']).toBe(TEST_INTERNAL_TOKEN);
  });

  it('relays 404 STAFF_NOT_FOUND', async () => {
    const response = await t.app.inject({
      method: 'GET',
      url: `/tip/staff/${UNKNOWN_PUBLIC_CODE}`,
    });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('STAFF_NOT_FOUND');
  });

  // light-my-request normalises dot segments itself, so these go over a real socket, where the
  // path reaches Fastify exactly as sent.
  it.each(['..', '%2E%2E', '%2e%2e', '.', '..%2Fadmin%2Frestaurants', 'ana', '7kq2m9xh4p'])(
    'answers 404 STAFF_NOT_FOUND for the malformed code %s without calling the api',
    async (code) => {
      const response = await rawGet(`/tip/staff/${code}`);
      expect(response.status).toBe(404);
      expect(JSON.parse(response.body).error.code).toBe('STAFF_NOT_FOUND');
      expect(t.api.requests).toHaveLength(0);
    },
  );
});

describe('POST /tip/tips', () => {
  it.each(['javascript:alert(1)', 'data:text/html,x', '/relative/checkout', ''])(
    'refuses the api checkoutUrl %j instead of sending the browser there',
    async (checkoutUrl) => {
      t.api.on('POST /v1/tips', { status: 201, body: { ...apiCreatedTip, checkoutUrl } });
      const response = await createTip(validTip);
      expect(response.statusCode).toBe(500);
      expect(response.json().error.code).toBe('INTERNAL_ERROR');
    },
  );

  it.each(['..', '%2E%2E', 'ana'])(
    'answers 404 STAFF_NOT_FOUND for the malformed publicCode %s without calling the api',
    async (publicCode) => {
      const response = await createTip({ ...validTip, publicCode });
      expect(response.statusCode).toBe(404);
      expect(response.json().error.code).toBe('STAFF_NOT_FOUND');
      expect(t.api.requests).toHaveLength(0);
    },
  );

  it('forwards the normalised body and the Idempotency-Key, and answers 201', async () => {
    const response = await createTip({ ...validTip, message: '  ¡Gracias!  ', payerName: '   ' });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual(apiCreatedTip);
    const call = t.api.requests[0];
    expect(call?.url).toBe('/v1/tips');
    expect(call?.headers['idempotency-key']).toBe(IDS.idempotencyKey);
    expect(JSON.parse(call?.body.toString('utf8') ?? '')).toEqual({
      ...validTip,
      message: '¡Gracias!',
    });
  });

  it.each([
    ['a missing key', null],
    ['a key that is not a UUID', 'abc'],
  ])('answers 400 for %s', async (_name, key) => {
    const response = await createTip(validTip, key);
    expect(response.statusCode).toBe(400);
    expect(response.json().error.details[0].path).toBe('idempotency-key');
    expect(t.api.requests).toHaveLength(0);
  });

  it.each([
    [{ publicCode: PUBLIC_CODE }, 'amountCents'],
    [{ ...validTip, amountCents: 10.5 }, 'amountCents'],
    [{ ...validTip, message: 'x'.repeat(141) }, 'message'],
    [{ ...validTip, payerName: 'x'.repeat(61) }, 'payerName'],
  ])('answers 400 for a body out of schema (%j)', async (payload, path) => {
    const response = await createTip(payload);
    expect(response.statusCode).toBe(400);
    expect(response.json().error.details[0].path).toBe(path);
  });

  it.each([
    [404, 'STAFF_NOT_FOUND'],
    [409, 'TIP_NOT_PAYABLE'],
    [422, 'AMOUNT_OUT_OF_RANGE'],
    [422, 'IDEMPOTENCY_KEY_REUSED'],
    [502, 'PAYMENT_PROVIDER_UNAVAILABLE'],
  ])('relays the api %i %s unchanged', async (status, code) => {
    t.api.on('POST /v1/tips', { status, body: apiError(code, `message of ${code}`) });
    const response = await createTip(validTip);
    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual(apiError(code, `message of ${code}`));
  });

  it('relays the details of an api 400', async () => {
    const details = [{ path: 'amountCents', message: 'Expected integer' }];
    t.api.on('POST /v1/tips', { status: 400, body: apiError('VALIDATION_ERROR', 'bad', details) });
    const response = await createTip(validTip);
    expect(response.json().error.details).toEqual(details);
  });

  it('limits the eleventh request of a client in a minute, per client IP', async () => {
    for (let i = 0; i < 10; i += 1) expect((await createTip(validTip)).statusCode).toBe(201);
    const limited = await createTip(validTip);
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe('RATE_LIMITED');
    expect(limited.headers['retry-after']).toBeDefined();
    expect((await createTip(validTip, IDS.idempotencyKey, '203.0.113.99')).statusCode).toBe(201);
  });
});

describe('GET /tip/tips/{tipId}', () => {
  it('returns the result with staff.publicCode and no message or payer', async () => {
    const response = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(apiTipResult);
    expect(response.json().staff.publicCode).toBe(PUBLIC_CODE);
  });

  it('strips what the contract does not list, even if the api sends it', async () => {
    t.api.on(`GET /v1/tips/${IDS.tip}`, {
      status: 200,
      body: { ...apiTipResult, message: 'secret', payerName: 'Juan' },
    });
    const body = (await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` })).json();
    expect(body).not.toHaveProperty('message');
    expect(body).not.toHaveProperty('payerName');
  });

  it('relays 404 TIP_NOT_FOUND and answers 400 for an id that is not a UUID', async () => {
    const missing = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.missing}` });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error.code).toBe('TIP_NOT_FOUND');
    const invalid = await t.app.inject({ method: 'GET', url: '/tip/tips/nope' });
    expect(invalid.statusCode).toBe(400);
  });
});

describe('api failures', () => {
  it('turns an api 401 UNAUTHORIZED_CALLER into 500 INTERNAL_ERROR', async () => {
    t.api.on(`GET /v1/tips/${IDS.tip}`, { status: 401, body: apiError('UNAUTHORIZED_CALLER') });
    const response = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` });
    expect(response.statusCode).toBe(500);
    expect(response.json().error.code).toBe('INTERNAL_ERROR');
  });

  it.each([500, 503])('turns an api %i into 502 UPSTREAM_UNAVAILABLE', async (status) => {
    t.api.on(`GET /v1/tips/${IDS.tip}`, { status, body: apiError('INTERNAL_ERROR') });
    const response = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` });
    expect(response.statusCode).toBe(502);
    expect(response.json().error.code).toBe('UPSTREAM_UNAVAILABLE');
  });

  it('turns an api body that is not an error envelope into 502', async () => {
    t.api.on(`GET /v1/tips/${IDS.tip}`, { status: 404, body: '<html>', contentType: 'text/html' });
    const response = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` });
    expect(response.statusCode).toBe(502);
  });

  it('turns an api answer that drifted from the contract into 500', async () => {
    t.api.on(`GET /v1/tips/${IDS.tip}`, { status: 200, body: { tipId: IDS.tip } });
    const response = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` });
    expect(response.statusCode).toBe(500);
    expect(response.json().error.code).toBe('INTERNAL_ERROR');
  });

  it('turns a refused connection into 502 UPSTREAM_UNAVAILABLE', async () => {
    await t.api.close();
    const response = await t.app.inject({ method: 'GET', url: `/tip/tips/${IDS.tip}` });
    expect(response.statusCode).toBe(502);
    expect(response.json().error.code).toBe('UPSTREAM_UNAVAILABLE');
  });
});
