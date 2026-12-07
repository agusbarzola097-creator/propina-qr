import { describe, expect, it } from 'vitest';
import { isErrorEnvelope } from './is-error-envelope';

describe('isErrorEnvelope', () => {
  it('accepts the contract shape and rejects anything else', () => {
    expect(isErrorEnvelope({ error: { code: 'NOT_FOUND', message: 'x' } })).toBe(true);
    expect(isErrorEnvelope({ error: 'x' })).toBe(false);
  });
});
