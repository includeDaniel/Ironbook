import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { id, timestamps } from './columns';
import { exercises } from './exercises';

/** A training plan ("ficha"), e.g. Workout A. */
export const routines = sqliteTable('routine', {
  id: id(),
  name: text('name').notNull(),
  position: integer('position').notNull().default(0),
  color: text('color'),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  ...timestamps,
});

/** An exercise planned inside a routine, with its targets. */
export const routineExercises = sqliteTable(
  'routine_exercise',
  {
    id: id(),
    routineId: text('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id),
    position: integer('position').notNull().default(0),
    /** Warm-up sets done before the preparation and working sets. */
    warmupSets: integer('warmup_sets').notNull().default(0),
    /** Preparation (feeder) sets approaching the working weight. */
    prepSets: integer('prep_sets').notNull().default(0),
    /** Working sets. */
    targetSets: integer('target_sets').notNull().default(3),
    repsMin: integer('reps_min'),
    repsMax: integer('reps_max'),
    restSeconds: integer('rest_seconds'),
    note: text('note'),
    ...timestamps,
  },
  (t) => [index('routine_exercise_routine_idx').on(t.routineId, t.position)],
);

export type Routine = typeof routines.$inferSelect;
export type NewRoutine = typeof routines.$inferInsert;
export type RoutineExercise = typeof routineExercises.$inferSelect;
export type NewRoutineExercise = typeof routineExercises.$inferInsert;
