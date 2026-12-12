import { PaymentProviderUnavailableError } from '../domain/payment-provider-unavailable.error.js';
import type {
  NewProviderPayment,
  PaymentProviderRepository,
  ProviderPayment,
} from '../domain/repositories/payment-provider.repository.js';

export class FakePaymentProvider implements PaymentProviderRepository {
  readonly requests: NewProviderPayment[] = [];
  failing = false;
  /** Runs after the provider has the request and before it answers: where a race fits. */
  beforeReply: (() => Promise<void>) | undefined;

  async createPayment(payment: NewProviderPayment): Promise<ProviderPayment> {
    this.requests.push(payment);
    if (this.failing) throw new PaymentProviderUnavailableError();
    await this.beforeReply?.();
    return {
      id: `pay_${payment.tipId.replaceAll('-', '').slice(0, 24)}`,
      checkoutUrl: `https://mock-pay.test/checkout/${payment.tipId}`,
    };
  }
}
