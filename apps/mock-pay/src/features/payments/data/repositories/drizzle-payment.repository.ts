import { and, desc, eq, inArray, lte } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import type { FinalPaymentStatus, Payment } from '../../domain/entities/payment.entity.js';
import type { PaymentNotification } from '../../domain/entities/payment-notification.entity.js';
import type {
  NewPayment,
  NotificationFactory,
  PaymentRepository,
} from '../../domain/repositories/payment.repository.js';
import { payments } from '../models/payment.model.js';
import { webhookDeliveries } from '../models/webhook-delivery.model.js';
import { webhookEvents } from '../models/webhook-event.model.js';
import { toPayment } from '../payment.mapper.js';

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

async function insertNotification(
  tx: Transaction,
  paymentId: string,
  notification: PaymentNotification,
): Promise<void> {
  const { event, deliveries } = notification;
  await tx.insert(webhookEvents).values({
    id: event.id,
    paymentId,
    type: event.type,
    body: event.body,
    createdAt: event.createdAt,
  });
  await tx.insert(webhookDeliveries).values(
    deliveries.map((delivery) => ({
      id: delivery.id,
      eventId: event.id,
      nextAttemptAt: delivery.nextAttemptAt,
      createdAt: event.createdAt,
    })),
  );
}

export class DrizzlePaymentRepository implements PaymentRepository {
  constructor(private readonly db: Database) {}

  async createIfAbsent(payment: NewPayment): Promise<{ payment: Payment; created: boolean }> {
    const [inserted] = await this.db
      .insert(payments)
      .values({ ...payment, status: 'pending', updatedAt: payment.createdAt })
      .onConflictDoNothing({ target: payments.idempotencyKey })
      .returning();
    if (inserted) return { payment: toPayment(inserted), created: true };

    const [existing] = await this.db
      .select()
      .from(payments)
      .where(eq(payments.idempotencyKey, payment.idempotencyKey));
    if (!existing) throw new Error('idempotency key conflicted but no payment holds it');
    return { payment: toPayment(existing), created: false };
  }

  async findById(id: string): Promise<Payment | null> {
    const [row] = await this.db.select().from(payments).where(eq(payments.id, id));
    return row ? toPayment(row) : null;
  }

  // Served by payments_created_at_idx.
  async listRecent(limit: number): Promise<Payment[]> {
    const rows = await this.db
      .select()
      .from(payments)
      .orderBy(desc(payments.createdAt))
      .limit(limit);
    return rows.map(toPayment);
  }

  transition(
    id: string,
    status: FinalPaymentStatus,
    now: Date,
    notify: NotificationFactory,
  ): Promise<Payment | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(payments)
        .set({ status, updatedAt: now, finalizedAt: now })
        .where(and(eq(payments.id, id), eq(payments.status, 'pending')))
        .returning();
      if (!row) return null;
      const moved = toPayment(row);
      await insertNotification(tx, moved.id, notify(moved, status));
      return moved;
    });
  }

  expireDue(now: Date, limit: number, notify: NotificationFactory): Promise<number> {
    return this.db.transaction(async (tx) => {
      // Claiming with SKIP LOCKED keeps two sweeps from expiring the same payment twice.
      const due = await tx
        .select({ id: payments.id })
        .from(payments)
        .where(and(eq(payments.status, 'pending'), lte(payments.expiresAt, now)))
        .orderBy(payments.expiresAt)
        .limit(limit)
        .for('update', { skipLocked: true });
      if (due.length === 0) return 0;

      const rows = await tx
        .update(payments)
        .set({ status: 'expired', updatedAt: now, finalizedAt: now })
        .where(
          and(
            inArray(
              payments.id,
              due.map((row) => row.id),
            ),
            eq(payments.status, 'pending'),
          ),
        )
        .returning();
      for (const row of rows) {
        const expired = toPayment(row);
        await insertNotification(tx, expired.id, notify(expired, 'expired'));
      }
      return rows.length;
    });
  }
}
