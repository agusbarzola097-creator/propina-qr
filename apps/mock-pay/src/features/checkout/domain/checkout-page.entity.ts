import { isLapsed, type PaymentStatus } from '../../payments/domain/entities/payment.entity.js';
import type { CheckoutPayment } from './checkout-payment.repository.js';

// A pending payment past its time is shown as expired even before the sweep gets to it.
export function displayStatus(payment: CheckoutPayment, now: Date): PaymentStatus {
  return payment.status === 'pending' && isLapsed(payment, now) ? 'expired' : payment.status;
}

export function returnUrlFor(payment: Pick<CheckoutPayment, 'id' | 'returnUrl'>): string {
  const url = new URL(payment.returnUrl);
  url.searchParams.set('payment_id', payment.id);
  return url.toString();
}
