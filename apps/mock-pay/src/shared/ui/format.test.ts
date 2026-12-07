import { describe, expect, it } from 'vitest';
import { formatAmount, formatClock } from './format.js';

describe('checkout formatting', () => {
  it('formats cents as a gateway amount', () => {
    expect(formatAmount(200000)).toBe('$ 2.000,00');
    expect(formatAmount(5)).toBe('$ 0,05');
    expect(formatAmount(123456789)).toBe('$ 1.234.567,89');
  });

  it('shows the expiry in Argentina time', () => {
    expect(formatClock(new Date('2026-12-07T15:15:00.000Z'))).toBe('12:15');
  });
});
