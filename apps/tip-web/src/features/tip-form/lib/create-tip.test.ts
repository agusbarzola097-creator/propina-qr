import { describe, expect, it } from 'vitest';
import type { BffReply } from '../../../shared/bff/transport';
import { mapCreateTipReply } from './create-tip';

const response = (status: number, body: unknown = undefined): BffReply => ({
  kind: 'response',
  status,
  body,
  retryAfterSeconds: undefined,
});
const errorBody = (code: string) => ({ error: { code, message: code } });

describe('mapCreateTipReply', () => {
  it('redirects to the checkout on 201', () => {
    const body = {
      tipId: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
      checkoutUrl: 'https://pay.example/checkout/pay_1',
    };
    expect(mapCreateTipReply(response(201, body))).toEqual({
      kind: 'redirect',
      checkoutUrl: 'https://pay.example/checkout/pay_1',
    });
  });

  it('never follows a checkout URL that is not http(s)', () => {
    const body = {
      tipId: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
      checkoutUrl: 'javascript:alert(1)',
    };
    expect(mapCreateTipReply(response(201, body)).kind).toBe('network-error');
  });

  it.each([
    [{ kind: 'unreachable' } as BffReply, 'network-error'],
    [response(500, errorBody('INTERNAL_ERROR')), 'network-error'],
    [response(502, errorBody('PAYMENT_PROVIDER_UNAVAILABLE')), 'network-error'],
    [response(502, errorBody('UPSTREAM_UNAVAILABLE')), 'network-error'],
    [response(404, errorBody('STAFF_NOT_FOUND')), 'not-available'],
    [response(429, errorBody('RATE_LIMITED')), 'rate-limited'],
    [response(422, errorBody('AMOUNT_OUT_OF_RANGE')), 'amount-out-of-range'],
    [response(422, errorBody('IDEMPOTENCY_KEY_REUSED')), 'refused'],
    [response(409, errorBody('TIP_NOT_PAYABLE')), 'refused'],
    [response(400, errorBody('VALIDATION_ERROR')), 'refused'],
    [response(422), 'refused'],
  ])('maps %j to %s', (reply, kind) => {
    expect(mapCreateTipReply(reply).kind).toBe(kind);
  });
});
