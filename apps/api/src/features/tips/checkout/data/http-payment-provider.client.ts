import { HttpRequestError, joinUrl, requestJson } from '../../../../core/http/json-http.js';
import { mockPayPaymentSchema } from '../../data/models/mock-pay-payment.model.js';
import { PaymentProviderUnavailableError } from '../domain/payment-provider-unavailable.error.js';
import type {
  NewProviderPayment,
  PaymentProviderRepository,
  ProviderPayment,
} from '../domain/repositories/payment-provider.repository.js';

export interface MockPayCreateConfig {
  readonly apiUrl: string;
  readonly apiKey: string;
  readonly notificationUrl: string;
  readonly tipWebPublicUrl: string;
  readonly timeoutMs: number;
}

interface ErrorLog {
  error(fields: object, message: string): void;
}

export class HttpPaymentProviderClient implements PaymentProviderRepository {
  constructor(
    private readonly config: MockPayCreateConfig,
    private readonly log: ErrorLog,
  ) {}

  async createPayment(payment: NewProviderPayment): Promise<ProviderPayment> {
    try {
      const body = await requestJson({
        url: joinUrl(this.config.apiUrl, '/v1/payments'),
        method: 'POST',
        headers: {
          authorization: `Bearer ${this.config.apiKey}`,
          'idempotency-key': `tip-${payment.tipId}`,
        },
        body: {
          amount: payment.amountCents,
          currency: 'ARS',
          description: payment.description,
          external_reference: payment.tipId,
          notification_url: this.config.notificationUrl,
          return_url: joinUrl(this.config.tipWebPublicUrl, `/resultado/${payment.tipId}`),
        },
        timeoutMs: this.config.timeoutMs,
      });
      const parsed = mockPayPaymentSchema.parse(body);
      return { id: parsed.id, checkoutUrl: parsed.checkout_url };
    } catch (error) {
      this.log.error(
        {
          err: error,
          tipId: payment.tipId,
          upstreamStatus: error instanceof HttpRequestError ? error.status : undefined,
        },
        'creating the payment failed',
      );
      throw new PaymentProviderUnavailableError();
    }
  }
}
