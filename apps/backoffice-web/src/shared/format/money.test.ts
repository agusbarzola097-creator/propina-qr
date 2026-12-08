import { describe, expect, it } from 'vitest';
import { formatArs } from './money';

describe('formatArs', () => {
  it.each([
    [0, '$0'],
    [100, '$1'],
    [10_000, '$100'],
    [200_000, '$2.000'],
    [10_000_000, '$100.000'],
    [123_456_700, '$1.234.567'],
    [200_050, '$2.000,50'],
    [5, '$0,05'],
    [-150_000, '-$1.500'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(formatArs(cents)).toBe(expected);
  });
});
