import type { Tip } from '../../../domain/tip.entity.js';

export interface NewTip {
  readonly staffId: string;
  readonly restaurantId: string;
  readonly amountCents: number;
  readonly message: string | null;
  readonly payerName: string | null;
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
}

export interface TipPayment {
  readonly providerPaymentId: string;
  readonly checkoutUrl: string;
}

export interface TipRepository {
  findByIdempotencyKey(idempotencyKey: string): Promise<Tip | null>;
  /** Resolves null, without inserting, when the idempotency key is already taken. */
  insertPending(tip: NewTip): Promise<Tip | null>;
  attachPayment(tipId: string, payment: TipPayment): Promise<void>;
}
