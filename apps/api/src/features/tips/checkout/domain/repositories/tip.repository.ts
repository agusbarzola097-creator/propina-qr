import type { ProviderRequestSnapshot, Tip } from '../../../domain/tip.entity.js';

export interface NewTip {
  readonly staffId: string;
  readonly restaurantId: string;
  readonly amountCents: number;
  readonly message: string | null;
  readonly payerName: string | null;
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly providerRequest: ProviderRequestSnapshot;
}

export interface TipPayment {
  readonly providerPaymentId: string;
  readonly checkoutUrl: string;
}

export interface TipRepository {
  findByIdempotencyKey(idempotencyKey: string): Promise<Tip | null>;
  /** Resolves null, without inserting, when the idempotency key is already taken. */
  insertPending(tip: NewTip): Promise<Tip | null>;
  /**
   * Stores the checkout only on a still-pending tip that has no other payment. Resolves false
   * when nothing was stored: the tip is final, or it already holds a different payment.
   */
  attachPayment(tipId: string, payment: TipPayment): Promise<boolean>;
}
