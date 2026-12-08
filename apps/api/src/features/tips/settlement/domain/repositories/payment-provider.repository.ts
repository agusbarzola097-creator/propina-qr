import type { TipStatus } from '../../../domain/tip.entity.js';

export interface ProviderPaymentState {
  readonly status: TipStatus;
  /** The provider's answer as received, kept as the reconciliation event's payload. */
  readonly payload: unknown;
}

export interface PaymentProviderRepository {
  /** Throws when the provider does not answer or answers an error. */
  getPayment(paymentId: string): Promise<ProviderPaymentState>;
}
