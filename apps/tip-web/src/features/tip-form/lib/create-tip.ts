import { createTipResponseSchema } from '@propina/bff-contract';
import { bffFromBrowser } from '../../../shared/bff/browser';
import { errorCodeOf, type BffReply } from '../../../shared/bff/transport';

export interface CreateTipInput {
  publicCode: string;
  amountCents: number;
  message: string;
  payerName: string;
}

/** What the form does next; each variant is one row of the spec's "Errores al tocar Pagar". */
export type CreateTipOutcome =
  | { kind: 'redirect'; checkoutUrl: string }
  | { kind: 'amount-out-of-range' }
  | { kind: 'not-available' }
  | { kind: 'rate-limited' }
  /** Nothing is known to have happened: retry with the same key. */
  | { kind: 'network-error' }
  /** The key is spent or the request was refused: retry with a new key. */
  | { kind: 'refused' };

export function mapCreateTipReply(reply: BffReply): CreateTipOutcome {
  if (reply.kind === 'unreachable') return { kind: 'network-error' };
  const { status, body } = reply;
  if (status === 201) {
    const parsed = createTipResponseSchema.safeParse(body);
    return parsed.success
      ? { kind: 'redirect', checkoutUrl: parsed.data.checkoutUrl }
      : { kind: 'network-error' };
  }
  if (status === 404) return { kind: 'not-available' };
  if (status === 429) return { kind: 'rate-limited' };
  if (status >= 500) return { kind: 'network-error' };
  if (status === 422 && errorCodeOf(body) === 'AMOUNT_OUT_OF_RANGE') {
    return { kind: 'amount-out-of-range' };
  }
  return { kind: 'refused' };
}

export async function createTip(
  input: CreateTipInput,
  idempotencyKey: string,
): Promise<CreateTipOutcome> {
  const message = input.message.trim();
  const payerName = input.payerName.trim();
  const reply = await bffFromBrowser('/tip/tips', {
    method: 'POST',
    headers: { 'idempotency-key': idempotencyKey },
    body: {
      publicCode: input.publicCode,
      amountCents: input.amountCents,
      ...(message ? { message } : {}),
      ...(payerName ? { payerName } : {}),
    },
  });
  return mapCreateTipReply(reply);
}
