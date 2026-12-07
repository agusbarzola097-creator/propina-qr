import { describe, expect, it } from 'vitest';
import { signBody, verifySignature } from './webhook-signature.value-object.js';

describe('webhook signature', () => {
  const body = '{"id":"evt_1"}';

  it('is 64 lowercase hex characters', () => {
    expect(signBody('secret', body)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('verifies the signature of the same bytes with the same secret', () => {
    expect(verifySignature('secret', body, signBody('secret', body))).toBe(true);
  });

  it('rejects another secret, other bytes, and signatures of the wrong length', () => {
    const signature = signBody('secret', body);
    expect(verifySignature('other', body, signature)).toBe(false);
    expect(verifySignature('secret', `${body} `, signature)).toBe(false);
    expect(verifySignature('secret', body, signature.slice(1))).toBe(false);
    expect(verifySignature('secret', body, '')).toBe(false);
  });
});
