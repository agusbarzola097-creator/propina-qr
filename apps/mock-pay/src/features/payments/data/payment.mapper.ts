import type { InferSelectModel } from 'drizzle-orm';
import type { payments } from '../../../core/database/schema.js';
import {
  FINAL_STATUSES,
  type Payment,
  type PaymentStatus,
} from '../domain/entities/payment.entity.js';

export type PaymentRow = InferSelectModel<typeof payments>;

const KNOWN_STATUSES: readonly string[] = ['pending', ...FINAL_STATUSES];

function toStatus(value: string): PaymentStatus {
  if (!KNOWN_STATUSES.includes(value))
    throw new Error(`unknown payment status in database: ${value}`);
  return value as PaymentStatus;
}

export function toPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    status: toStatus(row.status),
    amount: row.amount,
    currency: 'ARS',
    description: row.description,
    externalReference: row.externalReference,
    notificationUrl: row.notificationUrl,
    returnUrl: row.returnUrl,
    requestFingerprint: row.requestFingerprint,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    expiresAt: row.expiresAt,
  };
}
