import { and, eq, inArray, isNull, lte, or } from 'drizzle-orm';
import type { Database } from '../../../core/database/database.js';
import { payments, webhookDeliveries, webhookEvents } from '../../../core/database/schema.js';
import type {
  AttemptRecord,
  DueDelivery,
  WebhookDeliveryRepository,
} from '../domain/webhook-delivery.repository.js';

export class DrizzleWebhookDeliveryRepository implements WebhookDeliveryRepository {
  constructor(private readonly db: Database) {}

  async claimDue(now: Date, leaseUntil: Date, limit: number): Promise<DueDelivery[]> {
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

  async recordAttempt(id: string, record: AttemptRecord): Promise<void> {
    await this.db
      .update(webhookDeliveries)
      .set({
        status: record.status,
        attempts: record.attempts,
        nextAttemptAt: record.nextAttemptAt ?? undefined,
        lockedUntil: null,
        lastStatusCode: record.lastStatusCode,
        lastError: record.lastError,
        lastAttemptAt: record.attemptedAt,
      })
      .where(eq(webhookDeliveries.id, id));
  }
}
