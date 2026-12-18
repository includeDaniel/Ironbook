import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { id, timestamps } from './columns';

export const MEASUREMENT_TYPES = ['weight_reps', 'reps', 'time'] as const;
export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

export const exercises = sqliteTable(
  'exercise',
  {
    id: id(),
    /** Stable id from the seed dataset (null for user-created exercises). */
    sourceId: text('source_id').unique(),
    name: text('name').notNull(),
    primaryMuscle: text('primary_muscle').notNull(),
    secondaryMuscles: text('secondary_muscles', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .$defaultFn(() => []),
    equipment: text('equipment'),
    measurementType: text('measurement_type', { enum: MEASUREMENT_TYPES })
      .notNull()
      .default('weight_reps'),
    instructions: text('instructions', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .$defaultFn(() => []),
    images: text('images', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .$defaultFn(() => []),
    videoUrl: text('video_url'),
    isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(false),
    ...timestamps,
  },
  (t) => [index('exercise_primary_muscle_idx').on(t.primaryMuscle)],
);

export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;
