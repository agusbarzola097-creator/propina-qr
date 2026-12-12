import { describe, expect, it } from 'vitest';
import { formatBuenosAires } from './format-date';

describe('formatBuenosAires', () => {
  it('converts UTC to Buenos Aires time (UTC-3)', () => {
    expect(formatBuenosAires(new Date('2026-12-07T15:04:05.000Z'))).toEqual({
      date: '07/12/2026',
      time: '12:04',
    });
  });

  it('rolls the date back across midnight', () => {
    expect(formatBuenosAires(new Date('2026-12-08T01:30:00.000Z'))).toEqual({
      date: '07/12/2026',
      time: '22:30',
    });
  });
});
