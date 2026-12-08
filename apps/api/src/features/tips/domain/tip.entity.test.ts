import { describe, expect, it } from 'vitest';
import { decideTransition, FINAL_TIP_STATUSES, isFinalTipStatus } from './tip.entity.js';

const now = new Date('2026-12-07T15:00:00.000Z');

describe('decideTransition', () => {
  it('moves a pending tip to each final state', () => {
    expect(decideTransition({ status: 'pending' }, 'approved', now)).toEqual({
      status: 'approved',
      paidAt: now,
    });
    expect(decideTransition({ status: 'pending' }, 'rejected', now)).toEqual({
      status: 'rejected',
      paidAt: null,
    });
    expect(decideTransition({ status: 'pending' }, 'expired', now)).toEqual({
      status: 'expired',
      paidAt: null,
    });
  });

  it.each(FINAL_TIP_STATUSES)('never changes a tip that is already %s', (status) => {
    for (const outcome of FINAL_TIP_STATUSES) {
      expect(decideTransition({ status }, outcome, now)).toBeNull();
    }
  });

  it('knows which statuses are final', () => {
    expect(isFinalTipStatus('approved')).toBe(true);
    expect(isFinalTipStatus('pending')).toBe(false);
    expect(isFinalTipStatus('refunded')).toBe(false);
  });
});
