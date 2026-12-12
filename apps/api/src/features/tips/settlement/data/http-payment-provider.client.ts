import { joinUrl, requestJson } from '../../../../core/http/json-http.js';
import { mockPayPaymentSchema } from '../../data/models/mock-pay-payment.model.js';
import type {
  PaymentProviderRepository,
  ProviderPaymentState,
} from '../domain/repositories/payment-provider.repository.js';

export interface MockPayReadConfig {
  readonly apiUrl: string;
  readonly apiKey: string;
  readonly timeoutMs: number;
}

export class HttpPaymentProviderClient implements PaymentProviderRepository {
  constructor(private readonly config: MockPayReadConfig) {}

  async getPayment(paymentId: string): Promise<ProviderPaymentState> {
    const payload = await requestJson({
      url: joinUrl(this.config.apiUrl, `/v1/payments/${encodeURIComponent(paymentId)}`),
      method: 'GET',
      headers: { authorization: `Bearer ${this.config.apiKey}` },
      timeoutMs: this.config.timeoutMs,
    });
    return { status: mockPayPaymentSchema.parse(payload).status, payload };
  }
}
