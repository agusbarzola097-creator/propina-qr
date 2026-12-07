import { describe, expect, it } from 'vitest';
import { fingerprintTipRequest } from './tip-request-fingerprint.value-object.js';

const base = {
  publicCode: '7KQ2M9XH4P',
  amountCents: 200_000,
  message: 'Gracias',
  payerName: 'Juan',
};

describe('fingerprintTipRequest', () => {
  it('is a SHA-256 hex digest', () => {
    expect(fingerprintTipRequest(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is stable for the same body and ignores surrounding spaces', () => {
    expect(fingerprintTipRequest({ ...base, message: '  Gracias ' })).toBe(
      fingerprintTipRequest(base),
    );
  });

  it('treats an empty or absent optional text alike', () => {
    const withoutMessage = {
      publicCode: base.publicCode,
      amountCents: base.amountCents,
      payerName: base.payerName,
    };
    expect(fingerprintTipRequest({ ...base, message: '  ' })).toBe(
      fingerprintTipRequest(withoutMessage),
    );
  });

  it.each([
    { publicCode: 'AAAAAAAAAA' },
    { amountCents: 200_100 },
    { message: 'Otra cosa' },
    { payerName: 'Ana' },
  ])('changes when %o changes', (change) => {
    expect(fingerprintTipRequest({ ...base, ...change })).not.toBe(fingerprintTipRequest(base));
  });

  it('does not confuse a field moved into its neighbour', () => {
    expect(fingerprintTipRequest({ ...base, message: 'a', payerName: undefined })).not.toBe(
      fingerprintTipRequest({ ...base, message: undefined, payerName: 'a' }),
    );
  });
});
