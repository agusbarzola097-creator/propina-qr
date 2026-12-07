import { sql } from 'drizzle-orm';
import { char, check, index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const payments = pgTable(
  'payments',
  {
    id: text('id').primaryKey(),
    amount: integer('amount').notNull(),
    currency: char('currency', { length: 3 }).notNull(),
    description: text('description').notNull(),
    externalReference: text('external_reference').notNull(),
    notificationUrl: text('notification_url').notNull(),
    returnUrl: text('return_url').notNull(),
    status: text('status').notNull().default('pending'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    requestFingerprint: text('request_fingerprint').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
    expiresAt: timestamptz('expires_at').notNull(),
    finalizedAt: timestamptz('finalized_at'),
  },
  (table) => [
    check('payments_amount_positive', sql`${table.amount} > 0`),
    check(
      'payments_status_valid',
      sql`${table.status} IN ('pending','approved','rejected','expired')`,
    ),
    index('payments_expires_at_pending_idx')
      .on(table.expiresAt)
      .where(sql`${table.status} = 'pending'`),
    index('payments_created_at_idx').on(table.createdAt.desc()),
  ],
);
