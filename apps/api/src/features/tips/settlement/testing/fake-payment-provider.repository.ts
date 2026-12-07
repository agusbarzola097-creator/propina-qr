import type {
  PaymentProviderRepository,
  ProviderPaymentState,
} from '../domain/repositories/payment-provider.repository.js';

export class FakePaymentProvider implements PaymentProviderRepository {
  readonly states = new Map<string, ProviderPaymentState>();
  readonly failing = new Set<string>();

  async getPayment(paymentId: string): Promise<ProviderPaymentState> {
    if (this.failing.has(paymentId)) throw new Error('provider down');
    const state = this.states.get(paymentId);
    if (!state) throw new Error('payment not found');
    return state;
  }
}
