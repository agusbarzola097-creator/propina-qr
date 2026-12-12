import type { ProviderRequestSnapshot } from '../../../domain/tip.entity.js';

export interface NewProviderPayment extends ProviderRequestSnapshot {
  readonly tipId: string;
  readonly amountCents: number;
}

export interface ProviderPayment {
  readonly id: string;
  readonly checkoutUrl: string;
}

export interface PaymentProviderRepository {
  /** Throws PaymentProviderUnavailableError on any failure or timeout; never retries. */
  createPayment(payment: NewProviderPayment): Promise<ProviderPayment>;
}
