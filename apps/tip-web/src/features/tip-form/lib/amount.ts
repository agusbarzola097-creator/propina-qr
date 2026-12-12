import { formatArs } from '../../../shared/money/format-ars';

const CENTS_PER_PESO = 100;
// One digit more than the maximum has, so the "El máximo es" error can be seen and read.
const EXTRA_DIGITS = 1;

export interface AmountLimits {
  minCents: number;
  maxCents: number;
}

export type AmountIssue = 'too-low' | 'too-high';

/** The amount is kept as the digits the person typed (whole pesos, no leading zeros). */
export type AmountDigits = string;

export function maxDigits({ maxCents }: AmountLimits): number {
  return String(Math.floor(maxCents / CENTS_PER_PESO)).length + EXTRA_DIGITS;
}

/** Whatever was typed or pasted, reduced to the digits that fit the field. */
export function toAmountDigits(raw: string, limits: AmountLimits): AmountDigits {
  return raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, maxDigits(limits));
}

export function amountToCents(digits: AmountDigits): number | undefined {
  return digits === '' ? undefined : Number(digits) * CENTS_PER_PESO;
}

export function centsToDigits(cents: number): AmountDigits {
  return String(Math.round(cents / CENTS_PER_PESO));
}

/** `$3.500` for the number on screen; empty keeps the `$0` placeholder visible. */
export function formatAmountDigits(digits: AmountDigits): string {
  const cents = amountToCents(digits);
  return cents === undefined ? '' : formatArs(cents);
}

/** What is wrong with the amount, if anything. An empty amount is not an issue yet. */
export function amountIssue(digits: AmountDigits, limits: AmountLimits): AmountIssue | undefined {
  const cents = amountToCents(digits);
  if (cents === undefined) return undefined;
  if (cents > limits.maxCents) return 'too-high';
  if (cents < limits.minCents) return 'too-low';
  return undefined;
}

export function isPayable(digits: AmountDigits, limits: AmountLimits): boolean {
  return digits !== '' && amountIssue(digits, limits) === undefined;
}

/** A suggestion is marked when it equals the number, typed by hand or not: computed, not stored. */
export function isSuggestionMarked(digits: AmountDigits, suggestedCents: number): boolean {
  return amountToCents(digits) === suggestedCents;
}
