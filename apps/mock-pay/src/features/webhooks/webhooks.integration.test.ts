import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { webhookDeliveries } from '../payments/data/models/webhook-delivery.model.js';
import { TEST_WEBHOOK_SECRET } from '../../testing/test-config.js';
import { authHeaders, createTestApp, paymentBody, type TestApp } from '../../testing/test-app.js';
import { verifySignature } from './domain/webhook-signature.value-object.js';

let t: TestApp;
beforeAll(async () => (t = await createTestApp()));
afterAll(() => t.close());
beforeEach(() => t.reset());

async function createPayment(): Promise<string> {
  const response = await t.app.inject({
    method: 'POST',
    url: '/v1/payments',
    headers: authHeaders('key-1'),
    payload: paymentBody(),
  });
  return response.json().id;
}

const confirm = (id: string, action = 'approve') =>
  t.app.inject({
    method: 'POST',
    url: `/checkout/${id}/confirm`,
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    payload: `action=${action}`,
  });

const deliveries = () => t.database.db.select().from(webhookDeliveries);

describe('webhook dispatch', () => {
  it('sends the signed event to the notification url and settles the delivery', async () => {
    const id = await createPayment();
    await confirm(id);

    await t.jobs.dispatchWebhooks();

    expect(t.sender.sent).toHaveLength(1);
    const [request] = t.sender.sent;
    expect(request?.url).toBe('https://receiver.test/webhooks/mock-pay');
    expect(JSON.parse(request?.body ?? '{}')).toMatchObject({
      type: 'payment.updated',
      data: { payment_id: id, status: 'approved' },
    });
    expect(
      verifySignature(TEST_WEBHOOK_SECRET, request?.body ?? '', request?.signature ?? ''),
    ).toBe(true);
    expect(await deliveries()).toMatchObject([
      { status: 'succeeded', attempts: 1, lastStatusCode: 200 },
    ]);

    await t.jobs.dispatchWebhooks();
    expect(t.sender.sent).toHaveLength(1);
  });

  it('retries a 500 after 10 s and sends the same bytes again', async () => {
    t.responses.push({ statusCode: 500 });
    await confirm(await createPayment());

    await t.jobs.dispatchWebhooks();
    expect(await deliveries()).toMatchObject([
      { status: 'pending', attempts: 1, lastStatusCode: 500 },
    ]);

    t.advance(9_000);
    await t.jobs.dispatchWebhooks();
    expect(t.sender.sent).toHaveLength(1);

    t.advance(1_000);
    await t.jobs.dispatchWebhooks();
    expect(t.sender.sent).toHaveLength(2);
    expect(t.sender.sent[1]).toEqual(t.sender.sent[0]);
    expect(await deliveries()).toMatchObject([{ status: 'succeeded', attempts: 2 }]);
  });

  it('follows the 10 s, 1 min, 5 min schedule and then gives up', async () => {
    t.responses.push(
      { statusCode: 500 },
      { error: 'timeout' },
      { statusCode: 503 },
      { statusCode: 500 },
    );
    await confirm(await createPayment());

    for (const waitMs of [0, 10_000, 60_000, 300_000]) {
      t.advance(waitMs);
      await t.jobs.dispatchWebhooks();
    }

    const [delivery] = await deliveries();
    expect(delivery).toMatchObject({ status: 'failed', attempts: 4, lastStatusCode: 500 });
    t.advance(3_600_000);
    await t.jobs.dispatchWebhooks();
    expect(t.sender.sent).toHaveLength(4);
  });

  it('records a network error for the panel', async () => {
    t.responses.push({ error: 'connect ECONNREFUSED' });
    await confirm(await createPayment());
    await t.jobs.dispatchWebhooks();
    expect(await deliveries()).toMatchObject([
      { lastError: 'connect ECONNREFUSED', lastStatusCode: null },
    ]);
  });

  // PGlite has one connection, so the two runs are serialized: this proves the second finds the
  // delivery already settled; SKIP LOCKED under real concurrency is exercised against Postgres.
  it('does not send twice when a second run starts together with the first', async () => {
    await confirm(await createPayment());
    await Promise.all([t.jobs.dispatchWebhooks(), t.jobs.dispatchWebhooks()]);
    expect(t.sender.sent).toHaveLength(1);
  });

  it('drops the outcome of an attempt whose lease another run has taken over', async () => {
    await confirm(await createPayment());
    const send = t.sender.send.bind(t.sender);
    t.sender.send = async (request) => {
      await t.database.db
        .update(webhookDeliveries)
        .set({ lockedUntil: new Date('2026-12-07T15:10:00.000Z') });
      return send(request);
    };
    try {
      await t.jobs.dispatchWebhooks();
    } finally {
      t.sender.send = send;
    }

    expect(await deliveries()).toMatchObject([{ status: 'pending', attempts: 0 }]);
  });

  it('claims a delivery again once its lease has expired', async () => {
    await confirm(await createPayment());
    await t.database.db
      .update(webhookDeliveries)
      .set({ lockedUntil: new Date('2026-12-07T15:00:30.000Z') });

    await t.jobs.dispatchWebhooks();
    expect(t.sender.sent).toHaveLength(0);

    t.advance(30_000);
    await t.jobs.dispatchWebhooks();
    expect(t.sender.sent).toHaveLength(1);
  });
});

describe('test modes', () => {
  it('creates two independent deliveries with the same body and signature in duplicate mode', async () => {
    const duplicating = await createTestApp({ webhookDuplicate: true });
    try {
      const created = await duplicating.app.inject({
        method: 'POST',
        url: '/v1/payments',
        headers: authHeaders('key-d'),
        payload: paymentBody(),
      });
      await duplicating.app.inject({
        method: 'POST',
        url: `/checkout/${created.json().id}/confirm`,
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'action=approve',
      });
      duplicating.responses.push({ statusCode: 500 });

      await duplicating.jobs.dispatchWebhooks();

      expect(duplicating.sender.sent).toHaveLength(2);
      expect(duplicating.sender.sent[1]).toEqual(duplicating.sender.sent[0]);
      const rows = await duplicating.database.db.select().from(webhookDeliveries);
      expect(rows.map((row) => row.status).sort()).toEqual(['pending', 'succeeded']);
    } finally {
      await duplicating.close();
    }
  });

  it('holds the first attempt back in delayed mode, counting retries from each failure', async () => {
    const delayed = await createTestApp({ webhookDelaySeconds: 30 });
    try {
      const created = await delayed.app.inject({
        method: 'POST',
        url: '/v1/payments',
        headers: authHeaders('key-l'),
        payload: paymentBody(),
      });
      await delayed.app.inject({
        method: 'POST',
        url: `/checkout/${created.json().id}/confirm`,
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'action=approve',
      });

      await delayed.jobs.dispatchWebhooks();
      expect(delayed.sender.sent).toHaveLength(0);

      delayed.advance(30_000);
      delayed.responses.push({ statusCode: 500 });
      await delayed.jobs.dispatchWebhooks();
      expect(delayed.sender.sent).toHaveLength(1);

      delayed.advance(10_000);
      await delayed.jobs.dispatchWebhooks();
      expect(delayed.sender.sent).toHaveLength(2);
    } finally {
      await delayed.close();
    }
  });
});

describe('expiry sweep', () => {
  it('expires a lapsed pending payment, notifies it, and leaves live ones alone', async () => {
    const lapsed = await createPayment();
    t.advance(14 * 60_000);
    const live = (
      await t.app.inject({
        method: 'POST',
        url: '/v1/payments',
        headers: authHeaders('key-2'),
        payload: paymentBody(),
      })
    ).json().id;
    t.advance(60_000);

    await t.jobs.expirePayments();

    const status = async (id: string) =>
      (
        await t.app.inject({ method: 'GET', url: `/v1/payments/${id}`, headers: authHeaders() })
      ).json().status;
    expect(await status(lapsed)).toBe('expired');
    expect(await status(live)).toBe('pending');
    expect(await deliveries()).toHaveLength(1);

    await t.jobs.dispatchWebhooks();
    expect(JSON.parse(t.sender.sent[0]?.body ?? '{}').data).toMatchObject({
      payment_id: lapsed,
      status: 'expired',
    });

    await t.jobs.expirePayments();
    expect(await deliveries()).toHaveLength(1);
  });

  it('never expires an approved payment', async () => {
    const id = await createPayment();
    await confirm(id);
    t.advance(3_600_000);
    await t.jobs.expirePayments();
    const get = await t.app.inject({
      method: 'GET',
      url: `/v1/payments/${id}`,
      headers: authHeaders(),
    });
    expect(get.json().status).toBe('approved');
    expect(
      await t.database.db
        .select()
        .from(webhookDeliveries)
        .where(eq(webhookDeliveries.status, 'pending')),
    ).toHaveLength(1);
  });
});
