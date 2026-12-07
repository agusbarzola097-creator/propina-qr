import { describe, expect, it } from 'vitest';
import { canBePaymentId, generateEventId, generatePaymentId } from './prefixed-id.value-object.js';

describe('prefixed ids', () => {
  it('have the documented shape', () => {
    expect(generatePaymentId()).toMatch(/^pay_[A-Za-z0-9]{24}$/);
    expect(generateEventId()).toMatch(/^evt_[A-Za-z0-9]{24}$/);
    expect(generatePaymentId()).not.toBe(generatePaymentId());
  });

  it('tells a generated id from one too long to exist', () => {
    expect(canBePaymentId(generatePaymentId())).toBe(true);
    expect(canBePaymentId('x'.repeat(65))).toBe(false);
  });
});
