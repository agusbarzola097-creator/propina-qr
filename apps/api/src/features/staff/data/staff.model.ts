import { boolean, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { restaurantsTable } from '../../restaurants/data/restaurant.model.js';

export const staffTable = pgTable(
  'staff',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurantsTable.id, { onDelete: 'restrict' }),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
    publicCode: text('public_code').notNull().unique(),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('staff_restaurant_id_idx').on(table.restaurantId)],
);
