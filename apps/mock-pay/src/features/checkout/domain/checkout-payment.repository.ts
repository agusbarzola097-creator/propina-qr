import type { PaymentStatus } from '../../payments/domain/entities/payment.entity.js';

export type CheckoutAction = 'approve' | 'reject' | 'leave_pending';

export interface CheckoutPayment {
  readonly id: string;
  readonly status: PaymentStatus;
  readonly amount: number;
  readonly currency: string;
  readonly description: string;
  readonly returnUrl: string;
  readonly expiresAt: Date;
}

export interface CheckoutPayments {
  /** Throws PaymentNotFoundError for an unknown id. */
  find(id: string): Promise<CheckoutPayment>;
  /** Applies the action when it changes anything and returns the payment as it stands after. */
  confirm(id: string, action: CheckoutAction): Promise<CheckoutPayment>;
}
