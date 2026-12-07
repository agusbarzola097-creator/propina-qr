import { desc, eq } from 'drizzle-orm';
import type { Database } from '../../../core/database/database.js';
import { payments, webhookDeliveries, webhookEvents } from '../../../core/database/schema.js';
import type { PanelDelivery, PanelPayment, PanelReadModel } from '../domain/panel.repository.js';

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

export class DrizzlePanelRepository implements PanelReadModel {
  constructor(private readonly db: Database) {}

  async recentPayments(limit: number): Promise<PanelPayment[]> {
    return this.db
      .select({
        id: payments.id,
        createdAt: payments.createdAt,
        amount: payments.amount,
        currency: payments.currency,
        status: payments.status,
        externalReference: payments.externalReference,
        expiresAt: payments.expiresAt,
      })
      .from(payments)
      .orderBy(desc(payments.createdAt))
      .limit(limit);
  }

  async recentDeliveries(limit: number): Promise<PanelDelivery[]> {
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
