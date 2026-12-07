export interface NewProviderPayment {
  readonly tipId: string;
  readonly amountCents: number;
  readonly description: string;
}

export interface ProviderPayment {
  readonly id: string;
  readonly checkoutUrl: string;
}

export interface PaymentProviderRepository {
  /** Throws PaymentProviderUnavailableError on any failure or timeout; never retries. */
  createPayment(payment: NewProviderPayment): Promise<ProviderPayment>;
}
