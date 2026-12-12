import { describe, expect, it } from 'vitest';
import { dayInBuenosAires, formatDateTime, isAcceptedDate } from './dates';

describe('formatDateTime', () => {
  it('shows day/month/year and 24h time in Buenos Aires', () => {
    expect(formatDateTime('2026-12-07T15:04:05.000Z')).toBe('07/12/2026 12:04');
  });

  it('crosses to the previous day before 03:00 UTC', () => {
    expect(formatDateTime('2026-12-08T02:30:00.000Z')).toBe('07/12/2026 23:30');
  });

  it('writes midnight as 00:xx, not 24:xx', () => {
    expect(formatDateTime('2026-12-07T03:05:00.000Z')).toBe('07/12/2026 00:05');
  });
});

describe('dayInBuenosAires', () => {
  it('uses the local calendar day, not the UTC one', () => {
    expect(dayInBuenosAires(new Date('2026-12-08T02:30:00.000Z'))).toBe('2026-12-07');
    expect(dayInBuenosAires(new Date('2026-12-08T03:00:00.000Z'))).toBe('2026-12-08');
  });
});

describe('isAcceptedDate', () => {
  it.each(['1900-01-01', '2026-12-07', '9999-12-31'])('accepts %s', (value) => {
    expect(isAcceptedDate(value)).toBe(true);
  });

  it.each([
    undefined,
    '',
    '0002-07-12',
    '0202-07-12',
    '1899-12-31',
    '20261-07-12',
    '2026-02-31',
    '2026-7-1',
    'hoy',
  ])('rejects %s', (value) => {
    expect(isAcceptedDate(value)).toBe(false);
  });
});
