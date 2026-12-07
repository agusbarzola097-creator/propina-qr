export const FINAL_STATUSES = ['approved', 'rejected', 'expired'] as const;
export type FinalPaymentStatus = (typeof FINAL_STATUSES)[number];
export type PaymentStatus = 'pending' | FinalPaymentStatus;

export type ConfirmationAction = 'approve' | 'reject' | 'leave_pending';

export interface Payment {
  readonly id: string;
  readonly status: PaymentStatus;
  readonly amount: number;
  readonly currency: 'ARS';
  readonly description: string;
  readonly externalReference: string;
  readonly notificationUrl: string;
  readonly returnUrl: string;
  readonly requestFingerprint: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly expiresAt: Date;
}

export function isFinal(status: PaymentStatus): status is FinalPaymentStatus {
  return status !== 'pending';
}

// The one lapse rule: checkout shows a lapsed payment as expired before the sweep catches up.
export function isLapsed(payment: Pick<Payment, 'expiresAt'>, now: Date): boolean {
  return now.getTime() >= payment.expiresAt.getTime();
}

// Only a pending payment moves, and only to a final status: a final one never changes again.
export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return from === 'pending' && isFinal(to);
}

// The status a confirmation moves the payment to, or null when it changes nothing.
// A lapsed payment expires whatever was clicked.
export function resolveConfirmation(
  payment: Payment,
  action: ConfirmationAction,
  now: Date,
): FinalPaymentStatus | null {
  if (payment.status !== 'pending') return null;
  if (isLapsed(payment, now)) return 'expired';
  if (action === 'approve') return 'approved';
  if (action === 'reject') return 'rejected';
  return null;
}
