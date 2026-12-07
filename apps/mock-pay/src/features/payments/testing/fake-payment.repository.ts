import type { Payment } from '../domain/entities/payment.entity.js';
import type {
  NewPayment,
  NotificationFactory,
  PaymentRepository,
} from '../domain/repositories/payment.repository.js';
import type { FinalPaymentStatus } from '../domain/entities/payment.entity.js';
import type { PaymentNotification } from '../domain/entities/payment-notification.entity.js';

export class FakePaymentRepository implements PaymentRepository {
  readonly payments = new Map<string, Payment>();
  readonly notifications: PaymentNotification[] = [];
  private readonly byKey = new Map<string, string>();

  async createIfAbsent(newPayment: NewPayment): Promise<{ payment: Payment; created: boolean }> {
    const existingId = this.byKey.get(newPayment.idempotencyKey);
    const existing = existingId ? this.payments.get(existingId) : undefined;
    if (existing) return { payment: existing, created: false };
    const { idempotencyKey, ...rest } = newPayment;
    const payment: Payment = { ...rest, status: 'pending', updatedAt: newPayment.createdAt };
    this.payments.set(payment.id, payment);
    this.byKey.set(idempotencyKey, payment.id);
    return { payment, created: true };
  }

  async findById(id: string): Promise<Payment | null> {
    return this.payments.get(id) ?? null;
  }

  async listRecent(limit: number): Promise<Payment[]> {
    return [...this.payments.values()]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async transition(
    id: string,
    status: FinalPaymentStatus,
    now: Date,
    notify: NotificationFactory,
  ): Promise<Payment | null> {
    const current = this.payments.get(id);
    if (current?.status !== 'pending') return null;
    const moved: Payment = { ...current, status, updatedAt: now };
    this.payments.set(id, moved);
    this.notifications.push(notify(moved, status));
    return moved;
  }

  async expireDue(now: Date, limit: number, notify: NotificationFactory): Promise<number> {
    const due = [...this.payments.values()]
      .filter((p) => p.status === 'pending' && p.expiresAt <= now)
      .slice(0, limit);
    for (const payment of due) await this.transition(payment.id, 'expired', now, notify);
    return due.length;
  }
}
