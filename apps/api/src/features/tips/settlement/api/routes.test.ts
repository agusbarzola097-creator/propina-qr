import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  authHeaders,
  createTestApp,
  TEST_WEBHOOK_SECRET,
  type TestApp,
} from '../../../../app.test-support.js';
import { paymentEventsTable } from '../../data/models/payment-event.model.js';
import { tipsTable } from '../../data/models/tip.model.js';
import { FAKE_MOCK_PAY_API_KEY, FakeMockPay } from '../../testing/fake-mock-pay.test-support.js';
import {
  signBody,
  webhookBody,
  webhookRequest,
} from '../../testing/webhook-fixtures.test-support.js';

const KEY = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';
const EVENT_ID = 'evt_Q3nV8sK1xZ7mP2bL9cR4tY6w';

describe('POST /webhooks/mock-pay', () => {
  const lines: string[] = [];
  let testApp: TestApp;
  let mockPay: FakeMockPay;
  let tipId: string;
  let paymentId: string;

  beforeAll(async () => {
    mockPay = await FakeMockPay.start();
    testApp = await createTestApp({
      mockPayUrl: mockPay.url,
      logStream: { write: (line) => lines.push(line) },
    });
  });
  beforeEach(async () => {
    lines.length = 0;
    await testApp.reset({ seed: true });
    mockPay.payments.clear();
    const created = await testApp.app.inject({
      method: 'POST',
      url: '/v1/tips',
      headers: { ...authHeaders, 'idempotency-key': KEY },
      payload: { publicCode: '7KQ2M9XH4P', amountCents: 200_000, payerName: 'Juan Pagador' },
    });
    tipId = created.json().tipId;
    paymentId = [...mockPay.payments.keys()][0] ?? '';
    lines.length = 0;
  });
  afterAll(async () => {
    await testApp.close();
    await mockPay.close();
  });

  const send = (body: string, overrides?: Parameters<typeof webhookRequest>[1]) =>
    testApp.app.inject(webhookRequest(body, overrides));
  const tip = async () => {
    const [row] = await testApp.database.db.select().from(tipsTable).where(eq(tipsTable.id, tipId));
    return row;
  };
  const events = () => testApp.database.db.select().from(paymentEventsTable);

  it('approves a pending tip, stores the event and answers 204', async () => {
    const body = webhookBody({ eventId: EVENT_ID, paymentId, tipId });
    const response = await send(body);

    expect(response.statusCode).toBe(204);
    expect(response.body).toBe('');
    expect(await tip()).toMatchObject({ status: 'approved', providerPaymentId: paymentId });
    expect((await tip())?.paidAt).toBeInstanceOf(Date);
    expect(await events()).toEqual([
      expect.objectContaining({
        providerEventId: EVENT_ID,
        tipId,
        type: 'payment.updated',
        payload: JSON.parse(body),
      }),
    ]);
  });

  it.each(['rejected', 'expired'] as const)(
    'moves the tip to %s without a paidAt',
    async (status) => {
      const response = await send(webhookBody({ paymentId, tipId, status }));
      expect(response.statusCode).toBe(204);
      expect(await tip()).toMatchObject({ status, paidAt: null });
    },
  );

  it('answers 401 INVALID_SIGNATURE for a wrong, missing or other-key signature, and changes nothing', async () => {
    const body = webhookBody({ paymentId, tipId });
    const wrongBody = signBody(`${body} `);
    const nonAscii = `${'a'.repeat(63)}é`; // 64 characters but 65 bytes
    for (const signature of [wrongBody, null, 'abc', signBody(body, 'another-secret'), nonAscii]) {
      const response = await send(body, { signature });
      expect(response.statusCode).toBe(401);
      expect(response.json().error.code).toBe('INVALID_SIGNATURE');
    }
    expect(await tip()).toMatchObject({ status: 'pending' });
    expect(await events()).toEqual([]);
  });

  it('verifies the signature over the raw bytes, not over re-serialized JSON', async () => {
    const body = ` ${webhookBody({ paymentId, tipId })}\n`;
    expect((await send(body)).statusCode).toBe(204);
  });

  it('answers 401 UNAUTHORIZED_CALLER without the internal token, before any signature check', async () => {
    const response = await send(webhookBody({ paymentId, tipId }), { token: null });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('UNAUTHORIZED_CALLER');
  });

  it('answers 400 INVALID_PAYLOAD for a signed body out of schema or not JSON', async () => {
    for (const body of [
      'not json',
      '{"id":"evt_x"}',
      webhookBody({ paymentId, tipId }).replace('approved', 'refunded'),
    ]) {
      const response = await send(body);
      expect(response.statusCode).toBe(400);
      expect(response.json().error.code).toBe('INVALID_PAYLOAD');
    }
    expect(await events()).toEqual([]);
  });

  it('answers 404 TIP_NOT_FOUND for an unknown tip and stores nothing', async () => {
    const response = await send(
      webhookBody({ paymentId, tipId: '99999999-9999-4999-8999-999999999999' }),
    );
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('TIP_NOT_FOUND');
    expect(await events()).toEqual([]);
  });

  it('answers 409 PAYMENT_MISMATCH when the tip has another payment, and stores nothing', async () => {
    const response = await send(webhookBody({ paymentId: 'pay_zzzzzzzzzzzzzzzzzzzzzzzz', tipId }));
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('PAYMENT_MISMATCH');
    expect(await events()).toEqual([]);
    expect(await tip()).toMatchObject({ status: 'pending', providerPaymentId: paymentId });
    expect(lines.some((line) => line.includes('"level":50'))).toBe(true);
  });

  it('completes a missing provider_payment_id', async () => {
    await testApp.database.db.update(tipsTable).set({ providerPaymentId: null });
    expect((await send(webhookBody({ paymentId, tipId }))).statusCode).toBe(204);
    expect(await tip()).toMatchObject({ status: 'approved', providerPaymentId: paymentId });
  });

  it('answers 204 for a duplicate without touching the tip or the events', async () => {
    const body = webhookBody({ eventId: EVENT_ID, paymentId, tipId });
    await send(body);
    const afterFirst = await tip();

    const second = await send(body, { signature: signBody(body) });
    expect(second.statusCode).toBe(204);
    expect(await events()).toHaveLength(1);
    expect(await tip()).toEqual(afterFirst);
  });

  it('keeps a late event but never changes a final tip', async () => {
    await send(webhookBody({ eventId: EVENT_ID, paymentId, tipId, status: 'approved' }));
    const afterApproval = await tip();

    const late = await send(
      webhookBody({ eventId: 'evt_L4teEventAAAAAAAAAAAAAAA', paymentId, tipId, status: 'expired' }),
    );
    expect(late.statusCode).toBe(204);
    expect(await events()).toHaveLength(2);
    expect(await tip()).toEqual(afterApproval);
  });

  it('applies only the first transition when two different final events are sent together (they run one after the other on a single connection)', async () => {
    const [approved, rejected] = await Promise.all([
      send(
        webhookBody({
          eventId: 'evt_AAAAAAAAAAAAAAAAAAAAAAAA',
          paymentId,
          tipId,
          status: 'approved',
        }),
      ),
      send(
        webhookBody({
          eventId: 'evt_BBBBBBBBBBBBBBBBBBBBBBBB',
          paymentId,
          tipId,
          status: 'rejected',
        }),
      ),
    ]);
    expect([approved.statusCode, rejected.statusCode]).toEqual([204, 204]);
    expect(await events()).toHaveLength(2);
    const row = await tip();
    expect(['approved', 'rejected']).toContain(row?.status);
    expect(row?.paidAt === null).toBe(row?.status === 'rejected');
  });

  it('never logs the signature, the secrets or the payer name', async () => {
    const body = webhookBody({ paymentId, tipId });
    await send(body);
    await send(body, { signature: 'f'.repeat(64) });
    await send(body, { signature: null });
    await send(webhookBody({ paymentId: 'pay_zzzzzzzzzzzzzzzzzzzzzzzz', tipId }));

    const output = lines.join('\n');
    expect(output).not.toContain(signBody(body));
    expect(output).not.toContain('f'.repeat(64));
    expect(output).not.toContain(TEST_WEBHOOK_SECRET);
    expect(output).not.toContain(FAKE_MOCK_PAY_API_KEY);
    expect(output).not.toContain('Juan Pagador');
  });
});
