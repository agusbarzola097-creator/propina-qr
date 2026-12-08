import { describe, expect, it } from 'vitest';
import { AmountOutOfRangeError } from './amount-out-of-range.error.js';
import { ensureTipAmountInRange } from './tip-amount.rule.js';

describe('ensureTipAmountInRange', () => {
  it.each([10_000, 200_000, 10_000_000])('accepts %i', (amount) => {
    expect(ensureTipAmountInRange(amount)).toBe(amount);
  });

  it.each([0, -1, 9_999, 10_000_001, 1.5])('rejects %s with a 422', (amount) => {
    expect(() => ensureTipAmountInRange(amount)).toThrow(AmountOutOfRangeError);
    try {
      ensureTipAmountInRange(amount);
    } catch (error) {
      expect(error).toMatchObject({ statusCode: 422, code: 'AMOUNT_OUT_OF_RANGE' });
    }
  });
});
