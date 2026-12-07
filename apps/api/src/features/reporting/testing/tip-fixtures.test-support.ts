import { randomUUID } from 'node:crypto';
import type { Database } from '../../../core/database/database.js';
import { tipsTable } from '../../tips/data/models/tip.model.js';

export interface TipFixture {
  readonly staffId: string;
  readonly restaurantId: string;
  readonly createdAt: string;
  readonly status?: 'pending' | 'approved' | 'rejected' | 'expired';
  readonly paidAt?: string;
  readonly amountCents?: number;
  readonly message?: string;
}

// An approved tip without an explicit paidAt is paid at its creation time.
export async function insertTip(db: Database, tip: TipFixture): Promise<string> {
  const status = tip.status ?? 'approved';
  const paidAt = status === 'approved' ? new Date(tip.paidAt ?? tip.createdAt) : null;
  const [row] = await db
    .insert(tipsTable)
    .values({
      staffId: tip.staffId,
      restaurantId: tip.restaurantId,
      amountCents: tip.amountCents ?? 100_000,
      currency: 'ARS',
      message: tip.message ?? null,
      status,
      idempotencyKey: randomUUID(),
      requestFingerprint: 'fingerprint',
      createdAt: new Date(tip.createdAt),
      paidAt,
    })
    .returning({ id: tipsTable.id });
  if (!row) throw new Error('tip fixture was not inserted');
  return row.id;
}
