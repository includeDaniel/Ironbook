import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { timestamps } from './columns';

export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

/** Single-row table with the user's preferences. */
export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey().default(1),
  weightUnit: text('weight_unit', { enum: WEIGHT_UNITS }).notNull().default('kg'),
  defaultRestSeconds: integer('default_rest_seconds').notNull().default(90),
  /** 0 = Sunday, 1 = Monday. */
  weekStartsOn: integer('week_starts_on').notNull().default(1),
  ...timestamps,
});

export type Settings = typeof settings.$inferSelect;
