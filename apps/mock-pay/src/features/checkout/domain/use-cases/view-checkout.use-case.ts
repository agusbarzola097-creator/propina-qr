import type { PaymentStatus } from '../../../payments/domain/entities/payment.entity.js';
import { displayStatus, returnUrlFor } from '../checkout-page.entity.js';
import type { CheckoutPayment, CheckoutPayments } from '../checkout-payment.repository.js';

export interface ViewCheckoutInput {
  readonly paymentId: string;
}

export interface ViewCheckoutOutput {
  readonly payment: CheckoutPayment;
  readonly status: PaymentStatus;
  readonly returnUrl: string;
}

export class ViewCheckoutUseCase {
  constructor(
    private readonly payments: CheckoutPayments,
    private readonly now: () => Date,
  ) {}

  async execute(input: ViewCheckoutInput): Promise<ViewCheckoutOutput> {
    const payment = await this.payments.find(input.paymentId);
    return {
      payment,
      status: displayStatus(payment, this.now()),
      returnUrl: returnUrlFor(payment),
    };
  }
}
