import { sql } from 'drizzle-orm';
import { check, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { tipsTable } from './tip.model.js';

export const paymentEventsTable = pgTable(
  'payment_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    providerEventId: text('provider_event_id').notNull().unique(),
    tipId: uuid('tip_id')
      .notNull()
      .references(() => tipsTable.id, { onDelete: 'restrict' }),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('payment_events_type_check', sql`${table.type} IN ('payment.updated','reconciliation')`),
    index('payment_events_tip_id_idx').on(table.tipId),
  ],
);
