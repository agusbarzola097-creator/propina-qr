import { describe, expect, it } from 'vitest';
import { DayRange } from './day-range.value-object.js';

describe('DayRange', () => {
  it('accepts a single day, a normal range and open ends', () => {
    expect(DayRange.create('2026-12-07', '2026-12-07')).toMatchObject({
      from: '2026-12-07',
      to: '2026-12-07',
    });
    expect(DayRange.create('2026-12-01', '2026-12-31').from).toBe('2026-12-01');
    expect(DayRange.create(undefined, '2026-12-31').from).toBeUndefined();
    expect(DayRange.create('2026-12-01').to).toBeUndefined();
  });

  it('rejects from after to with INVALID_DATE_RANGE', () => {
    expect(() => DayRange.create('2026-12-31', '2026-12-01')).toThrowError(
      expect.objectContaining({ code: 'INVALID_DATE_RANGE', statusCode: 422 }),
    );
  });

  it('compares across month and year boundaries', () => {
    expect(() => DayRange.create('2027-01-01', '2026-12-31')).toThrow();
    expect(() => DayRange.create('2026-12-31', '2027-01-01')).not.toThrow();
  });
});
