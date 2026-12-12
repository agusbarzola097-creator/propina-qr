import { and, eq, isNull, or } from 'drizzle-orm';
import type { Database } from '../../../../../core/database/database.js';
import { TIP_CURRENCY } from '../../../../../shared/tips/tip-amount-limits.reference.js';
import type { Tip } from '../../../domain/tip.entity.js';
import { tipsTable } from '../../../data/models/tip.model.js';
import { tipSelection, toTip } from '../../../data/tip.mapper.js';
import type {
  NewTip,
  TipPayment,
  TipRepository,
} from '../../domain/repositories/tip.repository.js';

export class PgTipRepository implements TipRepository {
  constructor(private readonly db: Database) {}

  async findByIdempotencyKey(idempotencyKey: string): Promise<Tip | null> {
    const [row] = await this.db
      .select(tipSelection(tipsTable))
      .from(tipsTable)
      .where(eq(tipsTable.idempotencyKey, idempotencyKey));
    return row ? toTip(row) : null;
  }

  async insertPending(tip: NewTip): Promise<Tip | null> {
    const [row] = await this.db
      .insert(tipsTable)
      .values({
        staffId: tip.staffId,
        restaurantId: tip.restaurantId,
        amountCents: tip.amountCents,
        message: tip.message,
        payerName: tip.payerName,
        idempotencyKey: tip.idempotencyKey,
        requestFingerprint: tip.requestFingerprint,
        providerDescription: tip.providerRequest.description,
        providerNotificationUrl: tip.providerRequest.notificationUrl,
        providerReturnBaseUrl: tip.providerRequest.returnBaseUrl,
        currency: TIP_CURRENCY,
        status: 'pending',
      })
      .onConflictDoNothing({ target: tipsTable.idempotencyKey })
      .returning(tipSelection(tipsTable));
    return row ? toTip(row) : null;
  }

  async attachPayment(tipId: string, payment: TipPayment): Promise<boolean> {
    const updated = await this.db
      .update(tipsTable)
      .set({
        providerPaymentId: payment.providerPaymentId,
        checkoutUrl: payment.checkoutUrl,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(tipsTable.id, tipId),
          eq(tipsTable.status, 'pending'),
          or(
            isNull(tipsTable.providerPaymentId),
            eq(tipsTable.providerPaymentId, payment.providerPaymentId),
          ),
        ),
      )
      .returning({ id: tipsTable.id });
    return updated.length > 0;
  }
}
