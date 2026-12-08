import { describe, expect, it } from 'vitest';
import {
  amountIssue,
  amountToCents,
  centsToDigits,
  formatAmountDigits,
  isPayable,
  isSuggestionMarked,
  maxDigits,
  toAmountDigits,
} from './amount';

const limits = { minCents: 10_000, maxCents: 10_000_000 };

describe('toAmountDigits', () => {
  it.each([
    ['', ''],
    ['abc', ''],
    ['$3.500', '3500'],
    ['0', ''],
    ['007', '7'],
    ['1.234.567.890', '1234567'],
  ])('reduces %j to %j', (raw, expected) => {
    expect(toAmountDigits(raw, limits)).toBe(expected);
  });

  it('keeps one digit more than the maximum has', () => {
    expect(maxDigits(limits)).toBe(7);
    expect(toAmountDigits('150000', limits)).toBe('150000');
  });
});

describe('amount conversions', () => {
  it('turns pesos into cents and back', () => {
    expect(amountToCents('3500')).toBe(350_000);
    expect(amountToCents('')).toBeUndefined();
    expect(centsToDigits(200_000)).toBe('2000');
  });

  it('formats the number on screen, empty when nothing was typed', () => {
    expect(formatAmountDigits('3500')).toBe('$3.500');
    expect(formatAmountDigits('')).toBe('');
  });
});

describe('amountIssue and isPayable', () => {
  it.each([
    ['', undefined, false],
    ['5', 'too-low', false],
    ['99', 'too-low', false],
    ['100', undefined, true],
    ['100000', undefined, true],
    ['100001', 'too-high', false],
    ['150000', 'too-high', false],
  ])('amount %j gives %s (payable: %s)', (digits, issue, payable) => {
    expect(amountIssue(digits, limits)).toBe(issue);
    expect(isPayable(digits, limits)).toBe(payable);
  });
});

describe('isSuggestionMarked', () => {
  it('marks the suggestion equal to the number, however it was entered', () => {
    expect(isSuggestionMarked('5000', 500_000)).toBe(true);
    expect(isSuggestionMarked('5000', 200_000)).toBe(false);
    expect(isSuggestionMarked('', 100_000)).toBe(false);
  });
});
