import { describe, expect, it } from 'vitest';
import { isSuccessStatus, MAX_ATTEMPTS, planAfterAttempt } from './delivery-retry.entity.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const plusSeconds = (s: number) => new Date(NOW.getTime() + s * 1000);

describe('planAfterAttempt', () => {
  it('retries after 10 s, 1 min and 5 min, counted from the failure', () => {
    expect(planAfterAttempt(1, false, NOW)).toEqual({
      status: 'pending',
      nextAttemptAt: plusSeconds(10),
    });
    expect(planAfterAttempt(2, false, NOW)).toEqual({
      status: 'pending',
      nextAttemptAt: plusSeconds(60),
    });
    expect(planAfterAttempt(3, false, NOW)).toEqual({
      status: 'pending',
      nextAttemptAt: plusSeconds(300),
    });
  });

  it('gives up after the fourth attempt', () => {
    expect(MAX_ATTEMPTS).toBe(4);
    expect(planAfterAttempt(4, false, NOW)).toEqual({ status: 'failed', nextAttemptAt: null });
  });

  it('settles on success at any attempt', () => {
    expect(planAfterAttempt(1, true, NOW)).toEqual({ status: 'succeeded', nextAttemptAt: null });
    expect(planAfterAttempt(4, true, NOW)).toEqual({ status: 'succeeded', nextAttemptAt: null });
  });
});

describe('isSuccessStatus', () => {
  it('accepts only 2xx', () => {
    expect(isSuccessStatus(200)).toBe(true);
    expect(isSuccessStatus(204)).toBe(true);
    expect(isSuccessStatus(302)).toBe(false);
    expect(isSuccessStatus(500)).toBe(false);
    expect(isSuccessStatus(undefined)).toBe(false);
  });
});
