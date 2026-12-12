import { createHash } from 'node:crypto';

export interface TipRequestBody {
  readonly publicCode: string;
  readonly amountCents: number;
  readonly message?: string | undefined;
  readonly payerName?: string | undefined;
}

const blankToNull = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

// SHA-256 over a fixed-order array of the normalized fields, so an absent text and an empty
// one hash alike and the order of keys in the request never matters.
export function fingerprintTipRequest(body: TipRequestBody): string {
  const canonical = JSON.stringify([
    body.publicCode.trim(),
    body.amountCents,
    blankToNull(body.message),
    blankToNull(body.payerName),
  ]);
  return createHash('sha256').update(canonical).digest('hex');
}
