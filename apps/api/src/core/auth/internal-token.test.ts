import { describe, expect, it } from 'vitest';
import { tokensMatch } from './internal-token.js';

describe('tokensMatch', () => {
  it('accepts the exact token', () => {
    expect(tokensMatch('secret-token', 'secret-token')).toBe(true);
  });

  it('rejects a different token, a prefix, a longer token and a missing one', () => {
    expect(tokensMatch('secret-token', 'secret-tokeN')).toBe(false);
    expect(tokensMatch('secret-token', 'secret')).toBe(false);
    expect(tokensMatch('secret-token', 'secret-token-and-more')).toBe(false);
    expect(tokensMatch('secret-token', undefined)).toBe(false);
  });
});
