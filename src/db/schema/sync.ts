import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * How far each table has been synced with the cloud backup, for the account in
 * `user_id`. A different account starts over from zero.
 */
export const syncState = sqliteTable('sync_state', {
  tableName: text('table_name').primaryKey(),
  userId: text('user_id').notNull(),
  /** Local rows with `updated_at` up to this time (ms) have been sent. */
  pushedUntil: integer('pushed_until').notNull().default(0),
  /** Remote rows changed up to this server time (ISO) have been received. */
  pulledUntil: text('pulled_until'),
});
