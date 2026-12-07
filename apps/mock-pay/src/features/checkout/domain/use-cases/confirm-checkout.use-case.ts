import { returnUrlFor } from '../checkout-page.entity.js';
import type { CheckoutAction, CheckoutPayments } from '../checkout-payment.repository.js';

export interface ConfirmCheckoutInput {
  readonly paymentId: string;
  readonly action: CheckoutAction;
}

export interface ConfirmCheckoutOutput {
  readonly redirectTo: string;
}

export class ConfirmCheckoutUseCase {
  constructor(private readonly payments: CheckoutPayments) {}

  async execute(input: ConfirmCheckoutInput): Promise<ConfirmCheckoutOutput> {
    const payment = await this.payments.confirm(input.paymentId, input.action);
    return { redirectTo: returnUrlFor(payment) };
  }
}
