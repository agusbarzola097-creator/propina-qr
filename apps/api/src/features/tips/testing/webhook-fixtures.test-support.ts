import { createHmac } from 'node:crypto';
import { TEST_INTERNAL_TOKEN, TEST_WEBHOOK_SECRET } from '../../../app.test-support.js';

export const signBody = (body: string, secret = TEST_WEBHOOK_SECRET): string =>
  createHmac('sha256', secret).update(body).digest('hex');

export interface WebhookFixture {
  readonly eventId?: string;
  readonly paymentId: string;
  readonly tipId: string;
  readonly status?: 'approved' | 'rejected' | 'expired';
}

// The body is built the way mock-pay writes it: fixed key order, no spaces.
export function webhookBody(fixture: WebhookFixture): string {
  return JSON.stringify({
    id: fixture.eventId ?? 'evt_Q3nV8sK1xZ7mP2bL9cR4tY6w',
    type: 'payment.updated',
    data: {
      payment_id: fixture.paymentId,
      status: fixture.status ?? 'approved',
      external_reference: fixture.tipId,
    },
  });
}

export function webhookRequest(
  body: string,
  overrides: { signature?: string | null; token?: string | null } = {},
) {
  const signature = overrides.signature === undefined ? signBody(body) : overrides.signature;
  const token = overrides.token === undefined ? TEST_INTERNAL_TOKEN : overrides.token;
  return {
    method: 'POST' as const,
    url: '/webhooks/mock-pay',
    payload: body,
    headers: {
      'content-type': 'application/json',
      ...(token ? { 'x-internal-token': token } : {}),
      ...(signature ? { 'x-mockpay-signature': signature } : {}),
    },
  };
}
