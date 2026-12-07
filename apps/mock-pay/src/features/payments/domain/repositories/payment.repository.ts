import type { FinalPaymentStatus, Payment } from '../entities/payment.entity.js';
import type { PaymentNotification } from '../entities/payment-notification.entity.js';

export interface NewPayment extends Omit<Payment, 'status' | 'updatedAt'> {
  readonly idempotencyKey: string;
}

export type NotificationFactory = (
  payment: Payment,
  status: FinalPaymentStatus,
) => PaymentNotification;

export interface PaymentRepository {
  /** Inserts the payment unless its idempotency key exists; either way returns the stored one. */
  createIfAbsent(payment: NewPayment): Promise<{ payment: Payment; created: boolean }>;
  findById(id: string): Promise<Payment | null>;
  /** The most recently created payments, newest first. */
  listRecent(limit: number): Promise<Payment[]>;
  /**
   * Moves a pending payment to `status` and writes the notification the factory builds, in one
   * transaction. Returns null, writing nothing, when the payment is no longer pending.
   */
  transition(
    id: string,
    status: FinalPaymentStatus,
    now: Date,
    notify: NotificationFactory,
  ): Promise<Payment | null>;
  /** Expires up to `limit` pending payments whose time is up, each with its notification. */
  expireDue(now: Date, limit: number, notify: NotificationFactory): Promise<number>;
}
