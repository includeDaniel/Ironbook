import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { id, timestamps } from './columns';
import { exercises } from './exercises';
import { routines } from './routines';

export const ACTIVITY_TYPES = ['strength'] as const; // 'run' comes in phase 3
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/**
 * - warmup: light sets to warm up the muscles and joints.
 * - preparation: few reps approaching the working weight (feeder sets).
 * - normal, drop, failure: working sets.
 */
export const SET_TYPES = ['warmup', 'preparation', 'normal', 'drop', 'failure'] as const;
export type SetType = (typeof SET_TYPES)[number];

/** Warm-up and preparation sets do not count towards volume or records. */
export const NON_WORKING_SET_TYPES: readonly SetType[] = ['warmup', 'preparation'];

/** Root of every logged activity (strength now, running later). */
export const activities = sqliteTable(
  'activity',
  {
    id: id(),
    type: text('type', { enum: ACTIVITY_TYPES }).notNull(),
    startedAt: integer('started_at', { mode: 'timestamp_ms' }).notNull(),
    endedAt: integer('ended_at', { mode: 'timestamp_ms' }),
    note: text('note'),
    ...timestamps,
  },
  (t) => [index('activity_started_at_idx').on(t.startedAt)],
);

/** Strength-specific details of an activity. `routineId` is null for free workouts. */
export const strengthSessions = sqliteTable('strength_session', {
  id: id(),
  activityId: text('activity_id')
    .notNull()
    .unique()
    .references(() => activities.id, { onDelete: 'cascade' }),
  routineId: text('routine_id').references(() => routines.id, { onDelete: 'set null' }),
  ...timestamps,
});

/** An exercise performed in a session. */
export const sessionExercises = sqliteTable(
  'session_exercise',
  {
    id: id(),
    sessionId: text('session_id')
      .notNull()
      .references(() => strengthSessions.id, { onDelete: 'cascade' }),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id),
    position: integer('position').notNull().default(0),
    /** Targets copied from the routine when the session starts (null for free workouts). */
    targetRepsMin: integer('target_reps_min'),
    targetRepsMax: integer('target_reps_max'),
    /** Rest between sets, copied from the routine; drives the rest timer. */
    restSeconds: integer('rest_seconds'),
    note: text('note'),
    ...timestamps,
  },
  (t) => [
    index('session_exercise_session_idx').on(t.sessionId, t.position),
    index('session_exercise_exercise_idx').on(t.exerciseId),
  ],
);

/** A single set. Weight is always stored in kg and converted only in the UI. */
export const exerciseSets = sqliteTable(
  'exercise_set',
  {
    id: id(),
    sessionExerciseId: text('session_exercise_id')
      .notNull()
      .references(() => sessionExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    weightKg: real('weight_kg'),
    reps: integer('reps'),
    durationSeconds: integer('duration_seconds'),
    rpe: real('rpe'),
    type: text('type', { enum: SET_TYPES }).notNull().default('normal'),
    isCompleted: integer('is_completed', { mode: 'boolean' }).notNull().default(false),
    ...timestamps,
  },
  (t) => [index('exercise_set_session_exercise_idx').on(t.sessionExerciseId, t.setNumber)],
);

export type Activity = typeof activities.$inferSelect;
export type StrengthSession = typeof strengthSessions.$inferSelect;
export type SessionExercise = typeof sessionExercises.$inferSelect;
export type ExerciseSet = typeof exerciseSets.$inferSelect;
export type NewExerciseSet = typeof exerciseSets.$inferInsert;
export type NewSessionExercise = typeof sessionExercises.$inferInsert;
