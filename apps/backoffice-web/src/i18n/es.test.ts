import { describe, expect, it } from 'vitest';
import { es } from './es';

describe('es dictionary', () => {
  it('writes counts in singular and plural', () => {
    expect(es.summary.tipCount(1)).toBe('1 propina');
    expect(es.summary.tipCount(0)).toBe('0 propinas');
    expect(es.summary.tipCount(12)).toBe('12 propinas');
  });

  it('has the twelve months', () => {
    expect(es.summary.months).toHaveLength(12);
  });

  it('writes the pagination range', () => {
    expect(es.pagination.range(21, 40, 95)).toBe('21–40 de 95');
  });
});
