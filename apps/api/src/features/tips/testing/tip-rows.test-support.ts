import { randomUUID } from 'node:crypto';
import type { Database } from '../../../core/database/database.js';
import { SEED_RESTAURANTS } from '../../restaurants/domain/seed-restaurants.reference.js';
import { SEED_STAFF } from '../../staff/domain/seed-staff.reference.js';
import { tipsTable } from '../data/models/tip.model.js';

export interface TipRowFixture {
  readonly createdAt: Date;
  readonly status?: 'pending' | 'approved' | 'rejected' | 'expired';
  readonly providerPaymentId?: string | null;
  readonly nextReconcileAt?: Date | null;
}

// Needs the seed (reset({ seed: true })) for the staff and restaurant the row points to.
export async function insertTipRow(db: Database, fixture: TipRowFixture): Promise<string> {
  const status = fixture.status ?? 'pending';
  const [row] = await db
    .insert(tipsTable)
    .values({
      staffId: SEED_STAFF[0]?.id ?? '',
      restaurantId: SEED_RESTAURANTS[0]?.id ?? '',
      amountCents: 200_000,
      currency: 'ARS',
      status,
      providerPaymentId: fixture.providerPaymentId ?? null,
      idempotencyKey: randomUUID(),
      requestFingerprint: 'fingerprint',
      createdAt: fixture.createdAt,
      nextReconcileAt: fixture.nextReconcileAt ?? null,
      paidAt: status === 'approved' ? fixture.createdAt : null,
    })
    .returning({ id: tipsTable.id });
  if (!row) throw new Error('tip row was not inserted');
  return row.id;
}
