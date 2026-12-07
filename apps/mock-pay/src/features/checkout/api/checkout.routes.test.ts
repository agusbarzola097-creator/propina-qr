import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { webhookDeliveries } from '../../payments/data/models/webhook-delivery.model.js';
import { webhookEvents } from '../../payments/data/models/webhook-event.model.js';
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

async function createPayment(overrides: Record<string, unknown> = {}): Promise<string> {
  const response = await t.app.inject({
    method: 'POST',
    url: '/v1/payments',
    headers: authHeaders(`key-${Math.random()}`),
    payload: paymentBody(overrides),
  });
  return response.json().id;
}

const confirm = (id: string, action: string) =>
  t.app.inject({
    method: 'POST',
    url: `/checkout/${id}/confirm`,
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    payload: `action=${action}`,
  });

const counts = async () => ({
  events: (await t.database.db.select().from(webhookEvents)).length,
  deliveries: (await t.database.db.select().from(webhookDeliveries)).length,
});

describe('GET /checkout/{id}', () => {
  it('shows the amount, description, expiry and the three actions of a pending payment', async () => {
    const id = await createPayment();
    const response = await t.app.inject({ method: 'GET', url: `/checkout/${id}` });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.body).toContain('$ 2.000,00');
    expect(response.body).toContain('Propina para Ana Pérez en Bar Central');
    expect(response.body).toContain('Vence a las 12:15');
    expect(response.body).toContain(`action="/checkout/${id}/confirm"`);
    for (const value of ['approve', 'reject', 'leave_pending']) {
      expect(response.body).toContain(`value="${value}"`);
    }
  });

  it('escapes what the integrator sent', async () => {
    const id = await createPayment({ description: '<script>alert(1)</script>' });
    const response = await t.app.inject({ method: 'GET', url: `/checkout/${id}` });
    expect(response.body).not.toContain('<script>alert');
    expect(response.body).toContain('&lt;script&gt;');
  });

  it('answers 404 with an error page for an unknown id', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/checkout/pay_nope' });
    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.body).toContain('No encontramos este pago.');
  });

  it('answers 404 for an id too long to exist, on the page and on confirm', async () => {
    const id = 'x'.repeat(200);
    const page = await t.app.inject({ method: 'GET', url: `/checkout/${id}` });
    expect(page.statusCode).toBe(404);
    expect(page.body).toContain('No encontramos este pago.');
    expect((await confirm(id, 'approve')).statusCode).toBe(404);
  });

  it('puts one h1 on the pending page', async () => {
    const response = await t.app.inject({
      method: 'GET',
      url: `/checkout/${await createPayment()}`,
    });
    expect(response.body.match(/<h1[ >]/g)).toHaveLength(1);
  });

  it('shows a final payment with a link back to the merchant', async () => {
    const id = await createPayment();
    await confirm(id, 'approve');
    const response = await t.app.inject({ method: 'GET', url: `/checkout/${id}` });
    expect(response.body).toContain('Este pago ya fue aprobado');
    expect(response.body).toContain(
      `href="https://merchant.test/resultado/0b5f2a9e?payment_id=${id}"`,
    );
    expect(response.body).not.toContain('value="approve"');
  });

  it('shows a lapsed pending payment as expired before the sweep runs', async () => {
    const id = await createPayment();
    t.advance(15 * 60_000);
    const response = await t.app.inject({ method: 'GET', url: `/checkout/${id}` });
    expect(response.body).toContain('Este pago venció');
  });
});

describe('POST /checkout/{id}/confirm', () => {
  it('approves, redirects with 303 and writes the event and delivery', async () => {
    const id = await createPayment();
    const response = await confirm(id, 'approve');

    expect(response.statusCode).toBe(303);
    expect(response.headers.location).toBe(
      `https://merchant.test/resultado/0b5f2a9e?payment_id=${id}`,
    );
    expect(await counts()).toEqual({ events: 1, deliveries: 1 });

    const [event] = await t.database.db.select().from(webhookEvents);
    expect(event?.paymentId).toBe(id);
    expect(JSON.parse(event?.body ?? '{}').data.status).toBe('approved');
  });

  it('rejects', async () => {
    const id = await createPayment();
    await confirm(id, 'reject');
    const [event] = await t.database.db.select().from(webhookEvents);
    expect(JSON.parse(event?.body ?? '{}').data.status).toBe('rejected');
  });

  it('keeps the existing query of the return url', async () => {
    const id = await createPayment({ return_url: 'https://merchant.test/back?x=1' });
    const response = await confirm(id, 'approve');
    expect(response.headers.location).toBe(`https://merchant.test/back?x=1&payment_id=${id}`);
  });

  it('leaves the payment pending without a webhook', async () => {
    const id = await createPayment();
    const response = await confirm(id, 'leave_pending');
    expect(response.statusCode).toBe(303);
    expect(await counts()).toEqual({ events: 0, deliveries: 0 });
    const page = await t.app.inject({ method: 'GET', url: `/checkout/${id}` });
    expect(page.body).toContain('value="approve"');
  });

  it('does nothing on a repeated or conflicting confirmation', async () => {
    const id = await createPayment();
    await confirm(id, 'approve');
    const again = await confirm(id, 'approve');
    const other = await confirm(id, 'reject');

    expect(again.statusCode).toBe(303);
    expect(other.statusCode).toBe(303);
    expect(await counts()).toEqual({ events: 1, deliveries: 1 });
    const get = await t.app.inject({
      method: 'GET',
      url: `/v1/payments/${id}`,
      headers: authHeaders(),
    });
    expect(get.json().status).toBe('approved');
  });

  // PGlite has one connection, so the two requests run one after the other: this proves the second
  // is a no-op, and the real concurrent case is exercised against Postgres.
  it('turns a second approve sent together with the first into a single event', async () => {
    const id = await createPayment();
    await Promise.all([confirm(id, 'approve'), confirm(id, 'approve')]);
    expect(await counts()).toEqual({ events: 1, deliveries: 1 });
  });

  it('expires a lapsed payment instead of approving it, and still redirects', async () => {
    const id = await createPayment();
    t.advance(15 * 60_000);
    const response = await confirm(id, 'approve');

    expect(response.statusCode).toBe(303);
    const [event] = await t.database.db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.paymentId, id));
    expect(JSON.parse(event?.body ?? '{}').data.status).toBe('expired');
  });

  it('answers 400 for an invalid action or no body, and 404 for an unknown id', async () => {
    const id = await createPayment();
    const invalid = await confirm(id, 'refund');
    expect(invalid.statusCode).toBe(400);
    expect(invalid.headers['content-type']).toContain('text/html');

    const empty = await t.app.inject({ method: 'POST', url: `/checkout/${id}/confirm` });
    expect(empty.statusCode).toBe(400);

    expect((await confirm('pay_nope', 'approve')).statusCode).toBe(404);
    expect(await counts()).toEqual({ events: 0, deliveries: 0 });
  });
});
