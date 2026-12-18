import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { exerciseSets } from './activities';
import { id, timestamps } from './columns';
import { exercises } from './exercises';

export const RECORD_TYPES = ['max_weight', 'estimated_1rm', 'max_volume'] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

/** Personal records, computed when a session is saved and stored for fast reads. */
export const personalRecords = sqliteTable(
  'personal_record',
  {
    id: id(),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id),
    type: text('type', { enum: RECORD_TYPES }).notNull(),
    value: real('value').notNull(),
    setId: text('set_id').references(() => exerciseSets.id, { onDelete: 'set null' }),
    achievedAt: integer('achieved_at', { mode: 'timestamp_ms' }).notNull(),
    ...timestamps,
  },
  (t) => [index('personal_record_exercise_idx').on(t.exerciseId, t.type)],
);

export type PersonalRecord = typeof personalRecords.$inferSelect;
