import { and, desc, eq, inArray, isNull, lte, or } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import type {
  DeliveryActivity,
  DeliveryLog,
} from '../../domain/repositories/delivery-log.repository.js';
import type {
  OutboxAttempt,
  OutboxDelivery,
  WebhookOutbox,
} from '../../domain/repositories/webhook-outbox.repository.js';
import { payments } from '../models/payment.model.js';
import { webhookDeliveries } from '../models/webhook-delivery.model.js';
import { webhookEvents } from '../models/webhook-event.model.js';

// The body is the event's own JSON; a body that is not what we wrote shows as unknown.
function notifiedStatusOf(body: string): string {
  try {
    const parsed: unknown = JSON.parse(body);
    const status = (parsed as { data?: { status?: unknown } }).data?.status;
    return typeof status === 'string' ? status : 'unknown';
  } catch {
    return 'unknown';
  }
}

export class DrizzleWebhookOutboxRepository implements WebhookOutbox, DeliveryLog {
  constructor(private readonly db: Database) {}

  async claimDue(now: Date, leaseUntil: Date, limit: number): Promise<OutboxDelivery[]> {
    const claimedIds = await this.db.transaction(async (tx) => {
      // Uses the partial index on next_attempt_at; SKIP LOCKED lets concurrent runs claim apart.
      const due = await tx
        .select({ id: webhookDeliveries.id })
        .from(webhookDeliveries)
        .where(
          and(
            eq(webhookDeliveries.status, 'pending'),
            lte(webhookDeliveries.nextAttemptAt, now),
            or(isNull(webhookDeliveries.lockedUntil), lte(webhookDeliveries.lockedUntil, now)),
          ),
        )
        .orderBy(webhookDeliveries.nextAttemptAt)
        .limit(limit)
        .for('update', { skipLocked: true });
      if (due.length === 0) return [];
      const ids = due.map((row) => row.id);
      await tx
        .update(webhookDeliveries)
        .set({ lockedUntil: leaseUntil })
        .where(inArray(webhookDeliveries.id, ids));
      return ids;
    });
    if (claimedIds.length === 0) return [];

    return this.db
      .select({
        id: webhookDeliveries.id,
        attempts: webhookDeliveries.attempts,
        body: webhookEvents.body,
        notificationUrl: payments.notificationUrl,
      })
      .from(webhookDeliveries)
      .innerJoin(webhookEvents, eq(webhookEvents.id, webhookDeliveries.eventId))
      .innerJoin(payments, eq(payments.id, webhookEvents.paymentId))
      .where(inArray(webhookDeliveries.id, claimedIds));
  }

  async recordAttempt(id: string, leaseUntil: Date, attempt: OutboxAttempt): Promise<boolean> {
    const updated = await this.db
      .update(webhookDeliveries)
      .set({
        status: attempt.status,
        attempts: attempt.attempts,
        nextAttemptAt: attempt.nextAttemptAt ?? undefined,
        lockedUntil: null,
        lastStatusCode: attempt.lastStatusCode,
        lastError: attempt.lastError,
        lastAttemptAt: attempt.attemptedAt,
      })
      .where(and(eq(webhookDeliveries.id, id), eq(webhookDeliveries.lockedUntil, leaseUntil)))
      .returning({ id: webhookDeliveries.id });
    return updated.length > 0;
  }

  // Served by webhook_deliveries_created_at_idx.
  async listRecent(limit: number): Promise<DeliveryActivity[]> {
    const rows = await this.db
      .select({
        eventId: webhookEvents.id,
        paymentId: webhookEvents.paymentId,
        body: webhookEvents.body,
        status: webhookDeliveries.status,
        attempts: webhookDeliveries.attempts,
        lastStatusCode: webhookDeliveries.lastStatusCode,
        lastError: webhookDeliveries.lastError,
        lastAttemptAt: webhookDeliveries.lastAttemptAt,
        nextAttemptAt: webhookDeliveries.nextAttemptAt,
      })
      .from(webhookDeliveries)
      .innerJoin(webhookEvents, eq(webhookEvents.id, webhookDeliveries.eventId))
      .orderBy(desc(webhookDeliveries.createdAt))
      .limit(limit);
    return rows.map((row) => ({
      eventId: row.eventId,
      paymentId: row.paymentId,
      notifiedStatus: notifiedStatusOf(row.body),
      status: row.status,
      attempts: row.attempts,
      lastResult: row.lastStatusCode?.toString() ?? row.lastError,
      lastAttemptAt: row.lastAttemptAt,
      nextAttemptAt: row.status === 'pending' ? row.nextAttemptAt : null,
    }));
  }
}
