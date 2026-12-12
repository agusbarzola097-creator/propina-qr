import { BadGatewayError } from '../../../../core/errors/app-error.js';

export class PaymentProviderUnavailableError extends BadGatewayError {
  constructor() {
    super('PAYMENT_PROVIDER_UNAVAILABLE', 'The payment provider did not answer; retry');
  }
}
