import type { Payment } from '../../payments/domain/entities/payment.entity.js';
import type { ConfirmPaymentUseCase } from '../../payments/domain/use-cases/confirm-payment.use-case.js';
import type { GetPaymentUseCase } from '../../payments/domain/use-cases/get-payment.use-case.js';
import type {
  CheckoutAction,
  CheckoutPayment,
  CheckoutPayments,
} from '../domain/checkout-payment.repository.js';

const toCheckoutPayment = (payment: Payment): CheckoutPayment => ({
  id: payment.id,
  status: payment.status,
  amount: payment.amount,
  currency: payment.currency,
  description: payment.description,
  returnUrl: payment.returnUrl,
  expiresAt: payment.expiresAt,
});

// Reaches the payments feature only through the use-cases it exposes.
export class PaymentsFeatureCheckoutRepository implements CheckoutPayments {
  constructor(
    private readonly getPayment: GetPaymentUseCase,
    private readonly confirmPayment: ConfirmPaymentUseCase,
  ) {}

  async find(id: string): Promise<CheckoutPayment> {
    const { payment } = await this.getPayment.execute({ paymentId: id });
    return toCheckoutPayment(payment);
  }

  async confirm(id: string, action: CheckoutAction): Promise<CheckoutPayment> {
    const { payment } = await this.confirmPayment.execute({ paymentId: id, action });
    return toCheckoutPayment(payment);
  }
}
