import { describe, expect, it } from 'vitest';
import { IdempotencyKeyMissingError } from '../../../core/errors/app-error.js';
import {
  fingerprintOf,
  generateEventId,
  generatePaymentId,
  parseIdempotencyKey,
  type PaymentRequest,
} from './payment-request.value-object.js';

const request: PaymentRequest = {
  amount: 200000,
  currency: 'ARS',
  description: 'Propina',
  externalReference: 'ref',
  notificationUrl: 'https://n.test/hook',
  returnUrl: 'https://r.test/back',
};

describe('payment ids', () => {
  it('have the documented shape', () => {
    expect(generatePaymentId()).toMatch(/^pay_[A-Za-z0-9]{24}$/);
    expect(generateEventId()).toMatch(/^evt_[A-Za-z0-9]{24}$/);
    expect(generatePaymentId()).not.toBe(generatePaymentId());
  });
});

describe('fingerprintOf', () => {
  it('is stable and changes with any field', () => {
    expect(fingerprintOf(request)).toBe(fingerprintOf({ ...request }));
    expect(fingerprintOf(request)).toMatch(/^[0-9a-f]{64}$/);
    for (const change of [
      { amount: 1 },
      { description: 'otra' },
      { externalReference: 'otra' },
      { notificationUrl: 'https://n.test/otra' },
      { returnUrl: 'https://r.test/otra' },
    ]) {
      expect(fingerprintOf({ ...request, ...change })).not.toBe(fingerprintOf(request));
    }
  });
});

describe('parseIdempotencyKey', () => {
  it('accepts 1 to 255 printable ASCII characters', () => {
    expect(parseIdempotencyKey('tip-123')).toBe('tip-123');
    expect(parseIdempotencyKey('a'.repeat(255))).toHaveLength(255);
  });

  it.each([undefined, '', 'a'.repeat(256), 'ñ', 'tab\there'])('rejects %j', (raw) => {
    expect(() => parseIdempotencyKey(raw)).toThrow(IdempotencyKeyMissingError);
  });
});
