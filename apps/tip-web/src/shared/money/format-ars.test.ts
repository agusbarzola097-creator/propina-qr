import { describe, expect, it } from 'vitest';
import { formatArs } from './format-ars';

describe('formatArs', () => {
  it.each([
    [0, '$0'],
    [10000, '$100'],
    [100000, '$1.000'],
    [200000, '$2.000'],
    [10000000, '$100.000'],
    [123456700, '$1.234.567'],
    [200050, '$2.000,50'],
    [5, '$0,05'],
    [210, '$2,10'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(formatArs(cents)).toBe(expected);
  });
});
