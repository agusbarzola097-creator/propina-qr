import { pgTable, text } from 'drizzle-orm/pg-core';
import { payments, timestamptz } from './payment.model.js';

// The payments feature's outbox: written in the transaction of a status change.
export const webhookEvents = pgTable('webhook_events', {
  id: text('id').primaryKey(),
  paymentId: text('payment_id')
    .notNull()
    .references(() => payments.id),
  type: text('type').notNull(),
  body: text('body').notNull(),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});
