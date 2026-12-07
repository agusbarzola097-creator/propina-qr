import type { TipListItem, TipStatus } from '../domain/entities/tip-list-item.entity.js';

export interface TipListRow {
  readonly id: string;
  readonly status: string;
  readonly amountCents: number;
  readonly currency: string;
  readonly message: string | null;
  readonly payerName: string | null;
  readonly staffId: string;
  readonly staffDisplayName: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
  readonly providerPaymentId: string | null;
  readonly createdAt: Date;
  readonly paidAt: Date | null;
}

export function toTipListItem(row: TipListRow): TipListItem {
  return {
    id: row.id,
    // Guaranteed by the table's CHECK constraint.
    status: row.status as TipStatus,
    amountCents: row.amountCents,
    currency: row.currency,
    message: row.message,
    payerName: row.payerName,
    staff: { id: row.staffId, displayName: row.staffDisplayName },
    restaurant: { id: row.restaurantId, name: row.restaurantName },
    providerPaymentId: row.providerPaymentId,
    createdAt: row.createdAt,
    paidAt: row.paidAt,
  };
}
