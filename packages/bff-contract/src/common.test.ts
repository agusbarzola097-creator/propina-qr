import { describe, expect, it } from 'vitest';
import { MIN_DATE_ONLY, dateOnlySchema, summaryQuerySchema, listTipsQuerySchema } from './index.js';

describe('dateOnlySchema', () => {
  it('pins the minimum the api also enforces', () => {
    expect(MIN_DATE_ONLY).toBe('1900-01-01');
  });

  it.each(['1900-01-01', '2026-12-07', '9999-12-31'])('accepts %s', (value) => {
    expect(dateOnlySchema.safeParse(value).success).toBe(true);
  });

  it.each(['1899-12-31', '0000-01-01', '2026-02-31', '2026-7-1', 'hoy'])('rejects %s', (value) => {
    expect(dateOnlySchema.safeParse(value).success).toBe(false);
  });

  it('applies to the tips and summary filters', () => {
    expect(listTipsQuerySchema.safeParse({ from: '1899-12-31' }).success).toBe(false);
    expect(summaryQuerySchema.safeParse({ from: '1900-01-01', to: '1899-12-31' }).success).toBe(
      false,
    );
  });
});
