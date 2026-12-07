import { PaymentProviderUnavailableError } from '../domain/payment-provider-unavailable.error.js';
import type {
  NewProviderPayment,
  PaymentProviderRepository,
  ProviderPayment,
} from '../domain/repositories/payment-provider.repository.js';

export class FakePaymentProvider implements PaymentProviderRepository {
  readonly requests: NewProviderPayment[] = [];
  failing = false;

  async createPayment(payment: NewProviderPayment): Promise<ProviderPayment> {
    this.requests.push(payment);
    if (this.failing) throw new PaymentProviderUnavailableError();
    return {
      id: `pay_${payment.tipId.replaceAll('-', '').slice(0, 24)}`,
      checkoutUrl: `https://mock-pay.test/checkout/${payment.tipId}`,
    };
  }
}
