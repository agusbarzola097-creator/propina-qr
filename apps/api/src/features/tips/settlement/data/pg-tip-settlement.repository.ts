import { and, eq, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import type { Database } from '../../../../core/database/database.js';
import { paymentEventsTable } from '../../data/models/payment-event.model.js';
import { tipsTable } from '../../data/models/tip.model.js';
import { tipSelection, toTip } from '../../data/tip.mapper.js';
import type { Tip } from '../../domain/tip.entity.js';
import type {
  PaymentEventCommand,
  PaymentEventResult,
  ReconcilableTip,
  ReconciliationWindow,
  TipSettlementRepository,
} from '../domain/repositories/tip-settlement.repository.js';

export class PgTipSettlementRepository implements TipSettlementRepository {
  constructor(private readonly db: Database) {}

  async findTip(tipId: string): Promise<Tip | null> {
    const [row] = await this.db
      .select(tipSelection(tipsTable))
      .from(tipsTable)
      .where(eq(tipsTable.id, tipId));
    return row ? toTip(row) : null;
  }

  recordPaymentEvent(command: PaymentEventCommand): Promise<PaymentEventResult> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(paymentEventsTable)
        .values({
          providerEventId: command.providerEventId,
          tipId: command.tipId,
          type: command.type,
          payload: command.payload,
        })
        .onConflictDoNothing({ target: paymentEventsTable.providerEventId })
        .returning({ id: paymentEventsTable.id });
      if (inserted.length === 0) return 'duplicate';

      const now = new Date();
      // The status guard is what keeps a webhook and a reconciliation that run at the same
      // time, or a late event on a final tip, from overwriting each other.
      if (command.transition) {
        await tx
          .update(tipsTable)
          .set({
            status: command.transition.status,
            paidAt: command.transition.paidAt,
            providerPaymentId: sql`coalesce(${tipsTable.providerPaymentId}, ${command.providerPaymentId})`,
            updatedAt: now,
          })
          .where(and(eq(tipsTable.id, command.tipId), eq(tipsTable.status, 'pending')));
      } else {
        await tx
          .update(tipsTable)
          .set({ providerPaymentId: command.providerPaymentId, updatedAt: now })
          .where(and(eq(tipsTable.id, command.tipId), isNull(tipsTable.providerPaymentId)));
      }
      return 'recorded';
    });
  }

  async expireWithoutPayment(tipId: string): Promise<void> {
    await this.db
      .update(tipsTable)
      .set({ status: 'expired', updatedAt: new Date() })
      .where(
        and(
          eq(tipsTable.id, tipId),
          eq(tipsTable.status, 'pending'),
          isNull(tipsTable.providerPaymentId),
        ),
      );
  }

  // Uses the partial index on created_at where status = 'pending'. FOR UPDATE SKIP LOCKED
  // makes the lease atomic: a concurrent claim skips the rows this one has locked. Never-claimed
  // tips go first, then the one whose lease expired longest ago, so a tip whose lookup keeps
  // failing goes to the back instead of filling every batch.
  claimForReconciliation(window: ReconciliationWindow): Promise<ReconcilableTip[]> {
    const due = this.db
      .select({ id: tipsTable.id })
      .from(tipsTable)
      .where(
        and(
          eq(tipsTable.status, 'pending'),
          lte(tipsTable.createdAt, window.createdBefore),
          or(isNull(tipsTable.nextReconcileAt), lte(tipsTable.nextReconcileAt, window.now)),
        ),
      )
      .orderBy(sql`${tipsTable.nextReconcileAt} asc nulls first`, tipsTable.createdAt)
      .limit(window.limit)
      .for('update', { skipLocked: true });
    return this.db
      .update(tipsTable)
      .set({ nextReconcileAt: window.leaseUntil })
      .where(inArray(tipsTable.id, due))
      .returning({ id: tipsTable.id, providerPaymentId: tipsTable.providerPaymentId });
  }
}
