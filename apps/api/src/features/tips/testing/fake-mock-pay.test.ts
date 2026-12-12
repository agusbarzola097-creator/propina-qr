import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FAKE_MOCK_PAY_API_KEY, FakeMockPay } from './fake-mock-pay.test-support.js';

const validBody = {
  amount: 200_000,
  currency: 'ARS',
  description: 'Propina',
  external_reference: 'tip-1',
  notification_url: 'http://api.test/webhooks/mock-pay',
  return_url: 'http://tip.test/resultado/tip-1',
};

// The fake has to behave as docs/contracts/mock-pay.md says, or the api's tests agree only
// with the fake.
describe('FakeMockPay', () => {
  let mockPay: FakeMockPay;
  beforeAll(async () => {
    mockPay = await FakeMockPay.start();
  });
  afterAll(() => mockPay.close());

  const post = (key: string, body: object) =>
    fetch(`${mockPay.url}/v1/payments`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${FAKE_MOCK_PAY_API_KEY}`,
        'content-type': 'application/json',
        'idempotency-key': key,
      },
      body: JSON.stringify(body),
    });

  it('replays the payment for the same key and body', async () => {
    const first = await post('k-replay', validBody);
    const second = await post('k-replay', validBody);
    expect(second.status).toBe(201);
    expect(await second.json()).toEqual(await first.json());
  });

  it('answers 422 idempotency_key_reused for the same key with another body', async () => {
    await post('k-reused', validBody);
    const response = await post('k-reused', { ...validBody, amount: 300_000 });
    expect(response.status).toBe(422);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'idempotency_key_reused',
    );
  });

  it.each(['description', 'notification_url', 'return_url'])(
    'fingerprints %s like mock-pay: changing it under the same key answers 422',
    async (field) => {
      await post(`k-${field}`, validBody);
      const response = await post(`k-${field}`, { ...validBody, [field]: 'http://other.test/x' });
      expect(response.status).toBe(422);
    },
  );

  it('answers 400 for a description over 200 characters or a URL over 2000', async () => {
    const long = await post('k-desc', { ...validBody, description: 'x'.repeat(201) });
    expect(long.status).toBe(400);
    const url = await post('k-url', {
      ...validBody,
      return_url: `http://t.test/${'x'.repeat(2000)}`,
    });
    expect(url.status).toBe(400);
    const ok = await post('k-ok', { ...validBody, description: 'x'.repeat(200) });
    expect(ok.status).toBe(201);
  });
});
