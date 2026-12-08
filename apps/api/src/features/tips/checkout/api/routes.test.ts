import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  authHeaders,
  createTestApp,
  TEST_NOTIFICATION_URL,
  TEST_TIP_WEB_URL,
  type TestApp,
} from '../../../../app.test-support.js';
import { tipsTable } from '../../data/models/tip.model.js';
import { FAKE_MOCK_PAY_API_KEY, FakeMockPay } from '../../testing/fake-mock-pay.test-support.js';
import { eq } from 'drizzle-orm';
import { PgTipSettlementRepository } from '../../settlement/data/pg-tip-settlement.repository.js';

const KEY = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';
const body = {
  publicCode: '7KQ2M9XH4P',
  amountCents: 200_000,
  message: ' ¡Gracias! ',
  payerName: 'Juan',
};

describe('tips routes', () => {
  let testApp: TestApp;
  let mockPay: FakeMockPay;

  beforeAll(async () => {
    mockPay = await FakeMockPay.start();
    testApp = await createTestApp({
      mockPayUrl: mockPay.url,
      tuning: { providerTimeoutMs: 300 },
    });
  });
  beforeEach(async () => {
    await testApp.reset({ seed: true });
    mockPay.requests.length = 0;
    mockPay.payments.clear();
    mockPay.mode = 'up';
    mockPay.beforeCreateReply = undefined;
  });
  afterAll(async () => {
    await testApp.close();
    await mockPay.close();
  });

  const create = (payload: object, key: string | null = KEY) =>
    testApp.app.inject({
      method: 'POST',
      url: '/v1/tips',
      headers: { ...authHeaders, ...(key ? { 'idempotency-key': key } : {}) },
      payload,
    });

  const rowFor = async (tipId: string) => {
    const [row] = await testApp.database.db.select().from(tipsTable).where(eq(tipsTable.id, tipId));
    return row;
  };

  it('creates the tip, calls mock-pay once as the contract says and answers 201', async () => {
    const response = await create(body);

    expect(response.statusCode).toBe(201);
    const { tipId, checkoutUrl } = response.json();
    const [payment] = [...mockPay.payments.values()];
    expect(checkoutUrl).toBe(payment?.checkout_url);

    const [request] = mockPay.requests;
    expect(request).toMatchObject({
      method: 'POST',
      path: '/v1/payments',
      authorization: `Bearer ${FAKE_MOCK_PAY_API_KEY}`,
      idempotencyKey: `tip-${tipId}`,
      body: {
        amount: 200_000,
        currency: 'ARS',
        description: 'Propina para Ana Pérez en Bar Central',
        external_reference: tipId,
        notification_url: TEST_NOTIFICATION_URL,
        return_url: `${TEST_TIP_WEB_URL}/resultado/${tipId}`,
      },
    });
    expect(await rowFor(tipId)).toMatchObject({
      status: 'pending',
      providerPaymentId: payment?.id,
      checkoutUrl,
      message: '¡Gracias!',
      payerName: 'Juan',
      currency: 'ARS',
    });
  });

  it('answers the same tip and checkout for the same key and body, with one payment', async () => {
    const first = await create(body);
    const second = await create(body);

    expect(second.statusCode).toBe(201);
    expect(second.json()).toEqual(first.json());
    expect(mockPay.requests).toHaveLength(1);
  });

  it('answers 422 IDEMPOTENCY_KEY_REUSED for the same key with another body', async () => {
    await create(body);
    const response = await create({ ...body, amountCents: 300_000 });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(mockPay.requests).toHaveLength(1);
  });

  it('answers 502 when mock-pay times out and retakes the same tip on the retry', async () => {
    mockPay.mode = 'hang';
    const failed = await create(body);
    expect(failed.statusCode).toBe(502);
    expect(failed.json().error.code).toBe('PAYMENT_PROVIDER_UNAVAILABLE');
    const rows = await testApp.database.db.select().from(tipsTable);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: 'pending', checkoutUrl: null });

    mockPay.mode = 'up';
    const retried = await create(body);
    expect(retried.statusCode).toBe(201);
    expect(retried.json().tipId).toBe(rows[0]?.id);
    expect(await testApp.database.db.select().from(tipsTable)).toHaveLength(1);
  });

  it('answers 502 when mock-pay answers an error', async () => {
    mockPay.mode = 'down';
    const response = await create(body);
    expect(response.statusCode).toBe(502);
    expect(response.json().error.code).toBe('PAYMENT_PROVIDER_UNAVAILABLE');
  });

  it('answers 409 TIP_NOT_PAYABLE for a final tip that has no checkout', async () => {
    mockPay.mode = 'down';
    await create(body);
    await testApp.database.db.update(tipsTable).set({ status: 'expired' });

    mockPay.mode = 'up';
    const response = await create(body);
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('TIP_NOT_PAYABLE');
  });

  it('answers 409 TIP_NOT_PAYABLE and keeps the tip expired when reconciliation expires it during the mock-pay call', async () => {
    const settlement = new PgTipSettlementRepository(testApp.database.db);
    mockPay.beforeCreateReply = async () => {
      const [row] = await testApp.database.db.select().from(tipsTable);
      await settlement.expireWithoutPayment(row?.id ?? '');
    };

    const response = await create(body);

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('TIP_NOT_PAYABLE');
    const [row] = await testApp.database.db.select().from(tipsTable);
    expect(row).toMatchObject({ status: 'expired', checkoutUrl: null, providerPaymentId: null });
  });

  it('answers 404 for an unknown or inactive code, 422 for an amount out of range', async () => {
    const unknown = await create({ ...body, publicCode: 'ZZZZZZZZZZ' });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json().error.code).toBe('STAFF_NOT_FOUND');

    const tooSmall = await create(
      { ...body, amountCents: 9_999 },
      '11111111-1111-4111-8111-111111111111',
    );
    expect(tooSmall.statusCode).toBe(422);
    expect(tooSmall.json().error.code).toBe('AMOUNT_OUT_OF_RANGE');
    expect(mockPay.requests).toHaveLength(0);
  });

  it('answers 400 for a missing key or a body out of shape', async () => {
    expect((await create(body, null)).statusCode).toBe(400);
    expect((await create({ ...body, amountCents: 'mucho' })).statusCode).toBe(400);
    expect((await create({ ...body, message: 'x'.repeat(141) })).statusCode).toBe(400);
    expect((await create({ amountCents: 20_000 })).statusCode).toBe(400);
  });

  it('answers the status for the result screen, without message or payer name', async () => {
    const { tipId } = (await create(body)).json();

    const response = await testApp.app.inject({
      method: 'GET',
      url: `/v1/tips/${tipId}`,
      headers: authHeaders,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      tipId,
      status: 'pending',
      amountCents: 200_000,
      currency: 'ARS',
      staff: { displayName: 'Ana Pérez', publicCode: '7KQ2M9XH4P' },
      restaurant: { name: 'Bar Central' },
      paidAt: null,
    });

    const unknown = await testApp.app.inject({
      method: 'GET',
      url: '/v1/tips/99999999-9999-4999-8999-999999999999',
      headers: authHeaders,
    });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json().error.code).toBe('TIP_NOT_FOUND');
  });
});
