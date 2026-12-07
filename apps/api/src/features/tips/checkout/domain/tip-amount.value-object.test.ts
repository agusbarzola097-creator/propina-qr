import { describe, expect, it } from 'vitest';
import { AmountOutOfRangeError } from './amount-out-of-range.error.js';
import { TipAmount } from './tip-amount.value-object.js';

describe('TipAmount.ensureInRange', () => {
  it.each([10_000, 200_000, 10_000_000])('accepts %i', (amount) => {
    expect(TipAmount.ensureInRange(amount)).toBe(amount);
  });

  it.each([0, -1, 9_999, 10_000_001, 1.5])('rejects %s with a 422', (amount) => {
    expect(() => TipAmount.ensureInRange(amount)).toThrow(AmountOutOfRangeError);
    try {
      TipAmount.ensureInRange(amount);
    } catch (error) {
      expect(error).toMatchObject({ statusCode: 422, code: 'AMOUNT_OUT_OF_RANGE' });
    }
  });
});
