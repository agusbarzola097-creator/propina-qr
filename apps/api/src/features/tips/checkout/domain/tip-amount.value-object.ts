import { TIP_AMOUNT_LIMITS } from '../../../../shared/tips/tip-amount-limits.reference.js';
import { AmountOutOfRangeError } from './amount-out-of-range.error.js';

export const TipAmount = {
  /** Returns the amount when it is inside the allowed range; throws otherwise. */
  ensureInRange(amountCents: number): number {
    const { minCents, maxCents } = TIP_AMOUNT_LIMITS;
    if (!Number.isInteger(amountCents) || amountCents < minCents || amountCents > maxCents) {
      throw new AmountOutOfRangeError(minCents, maxCents);
    }
    return amountCents;
  },
};
