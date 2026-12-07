import { sql } from 'drizzle-orm';
import { check, char, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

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

export const webhookEvents = pgTable('webhook_events', {
  id: text('id').primaryKey(),
  paymentId: text('payment_id')
    .notNull()
    .references(() => payments.id),
  type: text('type').notNull(),
  body: text('body').notNull(),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

export const webhookDeliveries = pgTable(
  'webhook_deliveries',
  {
    id: uuid('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => webhookEvents.id),
    status: text('status').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamptz('next_attempt_at').notNull(),
    lockedUntil: timestamptz('locked_until'),
    lastStatusCode: integer('last_status_code'),
    lastError: text('last_error'),
    lastAttemptAt: timestamptz('last_attempt_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (table) => [
    check(
      'webhook_deliveries_status_valid',
      sql`${table.status} IN ('pending','succeeded','failed')`,
    ),
    index('webhook_deliveries_next_attempt_pending_idx')
      .on(table.nextAttemptAt)
      .where(sql`${table.status} = 'pending'`),
    index('webhook_deliveries_created_at_idx').on(table.createdAt.desc()),
  ],
);
