import { sql } from 'drizzle-orm';
import {
  char,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { restaurantsTable } from '../../../restaurants/data/restaurant.model.js';
import { staffTable } from '../../../staff/data/staff.model.js';

export const tipsTable = pgTable(
  'tips',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staffTable.id, { onDelete: 'restrict' }),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurantsTable.id, { onDelete: 'restrict' }),
    amountCents: integer('amount_cents').notNull(),
    currency: char('currency', { length: 3 }).notNull(),
    message: varchar('message', { length: 140 }),
    payerName: varchar('payer_name', { length: 60 }),
    status: text('status').notNull().default('pending'),
    providerPaymentId: text('provider_payment_id').unique(),
    checkoutUrl: text('checkout_url'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    requestFingerprint: text('request_fingerprint').notNull(),
    providerDescription: text('provider_description'),
    providerNotificationUrl: text('provider_notification_url'),
    providerReturnBaseUrl: text('provider_return_base_url'),
    nextReconcileAt: timestamp('next_reconcile_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (table) => [
    check('tips_amount_cents_check', sql`${table.amountCents} > 0`),
    check('tips_currency_check', sql`${table.currency} = 'ARS'`),
    check('tips_status_check', sql`${table.status} IN ('pending','approved','rejected','expired')`),
    check(
      'tips_paid_at_check',
      sql`(${table.status} = 'approved') = (${table.paidAt} IS NOT NULL)`,
    ),
    index('tips_created_at_id_idx').on(table.createdAt.desc(), table.id.desc()),
    index('tips_staff_id_created_at_idx').on(table.staffId, table.createdAt.desc()),
    index('tips_restaurant_id_created_at_idx').on(table.restaurantId, table.createdAt.desc()),
    index('tips_approved_paid_at_idx')
      .on(table.paidAt)
      .where(sql`${table.status} = 'approved'`),
    index('tips_pending_created_at_idx')
      .on(table.createdAt)
      .where(sql`${table.status} = 'pending'`),
  ],
);
