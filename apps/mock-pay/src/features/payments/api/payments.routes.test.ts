import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  authHeaders,
  createTestApp,
  paymentBody,
  type TestApp,
} from '../../../testing/test-app.js';

let t: TestApp;
beforeAll(async () => (t = await createTestApp()));
afterAll(() => t.close());
beforeEach(() => t.reset());

const post = (body: unknown, headers: Record<string, string> = authHeaders('key-1')) =>
  t.app.inject({ method: 'POST', url: '/v1/payments', headers, payload: body as object });

describe('authentication', () => {
  it('answers 401 without an API key, with a wrong one, and on GET too', async () => {
    const attempts: Record<string, string>[] = [
      {},
      { authorization: 'Bearer nope' },
      { authorization: 'Basic abc' },
    ];
    for (const headers of attempts) {
      const response = await post(paymentBody(), { ...headers, 'idempotency-key': 'k' });
      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({
        error: { code: 'unauthorized', message: expect.any(String) },
      });
    }
    const get = await t.app.inject({ method: 'GET', url: '/v1/payments/pay_x' });
    expect(get.statusCode).toBe(401);
  });
});

describe('POST /v1/payments', () => {
  it('creates a pending payment with the documented shape', async () => {
    const response = await post(paymentBody());

    expect(response.statusCode).toBe(201);
    expect(response.headers['idempotent-replayed']).toBeUndefined();
    const payment = response.json();
    expect(payment).toMatchObject({
      status: 'pending',
      amount: 200000,
      currency: 'ARS',
      external_reference: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
      created_at: '2026-12-07T15:00:00.000Z',
      expires_at: '2026-12-07T15:15:00.000Z',
      updated_at: '2026-12-07T15:00:00.000Z',
    });
    expect(payment.id).toMatch(/^pay_[A-Za-z0-9]{24}$/);
    expect(payment.checkout_url).toBe(`http://mock-pay.test/checkout/${payment.id}`);
  });

  it('replays the same payment for the same key and body', async () => {
    const first = await post(paymentBody());
    const second = await post(paymentBody());

    expect(second.statusCode).toBe(201);
    expect(second.headers['idempotent-replayed']).toBe('true');
    expect(second.json()).toEqual(first.json());
  });

  it('replays the payment as it is now, not as it was created', async () => {
    const created = (await post(paymentBody())).json();
    await t.app.inject({
      method: 'POST',
      url: `/checkout/${created.id}/confirm`,
      payload: 'action=approve',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });

    const replay = await post(paymentBody());
    expect(replay.json().status).toBe('approved');
  });

  it('answers 422 for the same key with another body', async () => {
    await post(paymentBody());
    const response = await post(paymentBody({ amount: 5 }));
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe('idempotency_key_reused');
  });

  // PGlite has one connection, so these requests run one after the other: this proves the replay
  // path, and the real concurrent case is exercised against Postgres (ON CONFLICT DO NOTHING).
  it('creates a single payment when a second request arrives with the same key', async () => {
    const [a, b] = await Promise.all([post(paymentBody()), post(paymentBody())]);
    expect(a.json().id).toBe(b.json().id);
    expect([a, b].filter((r) => r.headers['idempotent-replayed'] === 'true')).toHaveLength(1);
  });

  it('answers 400 idempotency_key_missing without the header or with 256 characters', async () => {
    for (const headers of [authHeaders(), authHeaders('a'.repeat(256))]) {
      const response = await post(paymentBody(), headers);
      expect(response.statusCode).toBe(400);
      expect(response.json().error.code).toBe('idempotency_key_missing');
    }
  });

  it.each([
    ['amount', { amount: 0 }],
    ['amount', { amount: 1.5 }],
    ['amount', { amount: '200' }],
    ['amount', { amount: 1_000_000_001 }],
    ['currency', { currency: 'USD' }],
    ['description', { description: '' }],
    ['external_reference', { external_reference: 'x'.repeat(256) }],
    ['notification_url', { notification_url: 'ftp://x.test/' }],
    ['return_url', { return_url: 'not a url' }],
    ['notification_url', { notification_url: 'http://a:b' }],
    ['return_url', { return_url: 'http://[x' }],
    ['return_url', { return_url: 'https://exa%mple' }],
  ])('answers 400 invalid_request naming %s for %j', async (param, override) => {
    const response = await post(paymentBody(override));
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatchObject({ code: 'invalid_request', param });
  });

  it('names the missing field', async () => {
    const rest: Record<string, unknown> = paymentBody();
    delete rest.amount;
    const response = await post(rest);
    expect(response.json().error).toMatchObject({ code: 'invalid_request', param: 'amount' });
  });
});

describe('GET /v1/payments/{id}', () => {
  it('answers 404 payment_not_found for an id too long to exist', async () => {
    const response = await t.app.inject({
      method: 'GET',
      url: `/v1/payments/${'x'.repeat(200)}`,
      headers: authHeaders(),
    });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('payment_not_found');
  });

  it('returns the payment, and 404 for an unknown id', async () => {
    const created = (await post(paymentBody())).json();

    const found = await t.app.inject({
      method: 'GET',
      url: `/v1/payments/${created.id}`,
      headers: authHeaders(),
    });
    expect(found.statusCode).toBe(200);
    expect(found.json()).toEqual(created);

    const missing = await t.app.inject({
      method: 'GET',
      url: '/v1/payments/pay_missing',
      headers: authHeaders(),
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error.code).toBe('payment_not_found');
  });
});
