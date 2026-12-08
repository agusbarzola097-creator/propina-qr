import { describe, expect, it } from 'vitest';
import { amountErrorText } from './amount-feedback';

const limits = { minCents: 10_000, maxCents: 10_000_000, suggestedCents: [] };
const base = { digits: '5', minChecked: false, serverRejectedAmount: false };

describe('amountErrorText', () => {
  it('shows no minimum error while the user is still typing', () => {
    expect(amountErrorText(base, limits)).toBeUndefined();
  });

  it('shows the minimum error once checked', () => {
    expect(amountErrorText({ ...base, minChecked: true }, limits)).toContain('$');
  });

  it('shows the maximum error at once', () => {
    expect(amountErrorText({ ...base, digits: '200000' }, limits)).toBeDefined();
  });

  it('prefers the bff rejection', () => {
    const text = amountErrorText({ ...base, digits: '2000', serverRejectedAmount: true }, limits);
    expect(text).toBeDefined();
  });

  it('shows nothing for a valid amount', () => {
    expect(amountErrorText({ ...base, digits: '2000', minChecked: true }, limits)).toBeUndefined();
  });
});
