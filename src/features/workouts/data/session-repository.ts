import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, max } from 'drizzle-orm';

import {
  activities,
  exerciseSets,
  exercises,
  personalRecords,
  routines,
  sessionExercises,
  strengthSessions,
  type Exercise,
  type ExerciseSet,
  type SessionExercise,
  type SetType,
} from '@/db/schema';
import type { Database } from '@/db/types';
import { createRoutineRepository } from '@/features/routines/data/routine-repository';
import { DEFAULT_TARGETS } from '@/features/routines/domain/targets';

import { planSets, type LoggedSet } from '../domain/session-plan';
import {
  exerciseBests,
  findRecords,
  sessionTotals,
  volumeChange,
  type ExerciseBests,
  type SessionRecord,
  type SessionTotals,
} from '../domain/summary';

export interface SessionExerciseDetail extends SessionExercise {
  exercise: Exercise;
  sets: ExerciseSet[];
  /** Sets from the last finished session with this exercise, for the "Anterior" column. */
  previous: LoggedSet[];
}

export interface SessionDetail {
  id: string;
  activityId: string;
  routineId: string | null;
  /** Routine name, or "Treino livre". */
  name: string;
  startedAt: Date;
  endedAt: Date | null;
  note: string | null;
  exercises: SessionExerciseDetail[];
}

export interface SessionSummary extends SessionTotals {
  durationMs: number;
  /** Fraction vs. the last finished session of the same routine (0.06 = +6%). */
  volumeChange: number | null;
  records: SessionRecord[];
}

export interface SetPatch {
  weightKg?: number | null;
  reps?: number | null;
  durationSeconds?: number | null;
  type?: SetType;
  isCompleted?: boolean;
}

export const FREE_WORKOUT_NAME = 'Treino livre';

export interface FinishedSessionStats {
  id: string;
  /** Routine name, or "Treino livre". */
  name: string;
  startedAt: Date;
  endedAt: Date;
  volumeKg: number;
}

export function createSessionRepository(db: Database) {
  const routineRepository = createRoutineRepository(db);

  /** Finished, not deleted strength sessions. */
  const finished = and(isNotNull(activities.endedAt), isNull(activities.deletedAt));

  function setsOf(sessionExerciseId: string): ExerciseSet[] {
    return db
      .select()
      .from(exerciseSets)
      .where(eq(exerciseSets.sessionExerciseId, sessionExerciseId))
      .orderBy(asc(exerciseSets.setNumber))
      .all();
  }

  /** Rewrites set numbers as 1..n in the current order. */
  function renumber(sessionExerciseId: string) {
    setsOf(sessionExerciseId).forEach((set, index) => {
      if (set.setNumber !== index + 1) {
        db.update(exerciseSets)
          .set({ setNumber: index + 1 })
          .where(eq(exerciseSets.id, set.id))
          .run();
      }
    });
  }

  /** Completed sets from the most recent finished session that included the exercise. */
  function previousSets(exerciseId: string, before?: Date): LoggedSet[] {
    const last = db
      .select({ id: sessionExercises.id })
      .from(sessionExercises)
      .innerJoin(strengthSessions, eq(strengthSessions.id, sessionExercises.sessionId))
      .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
      .where(
        and(
          eq(sessionExercises.exerciseId, exerciseId),
          finished,
          before ? lt(activities.startedAt, before) : undefined,
        ),
      )
      .orderBy(desc(activities.startedAt))
      .limit(1)
      .get();
    if (!last) return [];
    return setsOf(last.id)
      .filter((set) => set.isCompleted)
      .map(({ type, weightKg, reps, durationSeconds }) => ({
        type,
        weightKg,
        reps,
        durationSeconds,
      }));
  }

  /** Best estimated 1RM and weight per exercise over finished sessions before a date. */
  function bestsBefore(exerciseIds: readonly string[], before: Date) {
    const bests = new Map<string, ExerciseBests>();
    if (exerciseIds.length === 0) return bests;
    const rows = db
      .select({ exerciseId: sessionExercises.exerciseId, set: exerciseSets })
      .from(exerciseSets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, exerciseSets.sessionExerciseId))
      .innerJoin(strengthSessions, eq(strengthSessions.id, sessionExercises.sessionId))
      .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
      .where(
        and(
          inArray(sessionExercises.exerciseId, [...exerciseIds]),
          finished,
          lt(activities.startedAt, before),
        ),
      )
      .all();
    const byExercise = new Map<string, ExerciseSet[]>();
    for (const { exerciseId, set } of rows) {
      byExercise.set(exerciseId, [...(byExercise.get(exerciseId) ?? []), set]);
    }
    for (const [exerciseId, sets] of byExercise) bests.set(exerciseId, exerciseBests(sets));
    return bests;
  }

  function insertExercise(
    sessionId: string,
    exerciseId: string,
    position: number,
    plan: {
      warmupSets: number;
      prepSets: number;
      targetSets: number;
      repsMin: number | null;
      repsMax: number | null;
      restSeconds: number | null;
    },
  ) {
    const item = db
      .insert(sessionExercises)
      .values({
        sessionId,
        exerciseId,
        position,
        targetRepsMin: plan.repsMin,
        targetRepsMax: plan.repsMax,
        restSeconds: plan.restSeconds,
      })
      .returning()
      .get();
    planSets(plan, previousSets(exerciseId)).forEach((set, index) => {
      db.insert(exerciseSets)
        .values({ sessionExerciseId: item.id, setNumber: index + 1, ...set })
        .run();
    });
    return item;
  }

  const repository = {
    /** The session in progress (started, not finished), if any. Only one at a time. */
    getActiveId(): string | undefined {
      return db
        .select({ id: strengthSessions.id })
        .from(strengthSessions)
        .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
        .where(and(isNull(activities.endedAt), isNull(activities.deletedAt)))
        .orderBy(desc(activities.startedAt))
        .limit(1)
        .get()?.id;
    },

    /**
     * Starts a session from a routine (or a free one without `routineId`), with
     * the routine's sets prefilled from last time. Returns the session id.
     */
    start(routineId?: string, now = new Date()): string {
      return db.transaction(() => {
        const activity = db
          .insert(activities)
          .values({ type: 'strength', startedAt: now })
          .returning()
          .get();
        const session = db
          .insert(strengthSessions)
          .values({ activityId: activity.id, routineId: routineId ?? null })
          .returning()
          .get();
        const routine = routineId ? routineRepository.get(routineId) : undefined;
        routine?.exercises.forEach((item, position) =>
          insertExercise(session.id, item.exerciseId, position, item),
        );
        return session.id;
      });
    },

    get(sessionId: string): SessionDetail | undefined {
      const row = db
        .select({ session: strengthSessions, activity: activities, routineName: routines.name })
        .from(strengthSessions)
        .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
        .leftJoin(routines, eq(routines.id, strengthSessions.routineId))
        .where(and(eq(strengthSessions.id, sessionId), isNull(activities.deletedAt)))
        .get();
      if (!row) return undefined;
      const items = db
        .select({ item: sessionExercises, exercise: exercises })
        .from(sessionExercises)
        .innerJoin(exercises, eq(exercises.id, sessionExercises.exerciseId))
        .where(eq(sessionExercises.sessionId, sessionId))
        .orderBy(asc(sessionExercises.position))
        .all();
      return {
        id: row.session.id,
        activityId: row.activity.id,
        routineId: row.session.routineId,
        name: row.routineName ?? FREE_WORKOUT_NAME,
        startedAt: row.activity.startedAt,
        endedAt: row.activity.endedAt,
        note: row.activity.note,
        exercises: items.map(({ item, exercise }) => ({
          ...item,
          exercise,
          sets: setsOf(item.id),
          previous: previousSets(item.exerciseId, row.activity.startedAt),
        })),
      };
    },

    /** Adds an exercise at the end (free workouts, or extras), with default sets. */
    addExercise(sessionId: string, exerciseId: string): SessionExercise {
      const last = db
        .select({ value: max(sessionExercises.position) })
        .from(sessionExercises)
        .where(eq(sessionExercises.sessionId, sessionId))
        .get();
      return insertExercise(sessionId, exerciseId, (last?.value ?? -1) + 1, DEFAULT_TARGETS);
    },

    removeExercise(sessionExerciseId: string): void {
      db.delete(sessionExercises).where(eq(sessionExercises.id, sessionExerciseId)).run();
    },

    /** Adds a working set after the last one, copying its weight and reps. */
    addSet(sessionExerciseId: string): ExerciseSet {
      const sets = setsOf(sessionExerciseId);
      const last = sets[sets.length - 1];
      return db
        .insert(exerciseSets)
        .values({
          sessionExerciseId,
          setNumber: sets.length + 1,
          type: 'normal',
          weightKg: last?.weightKg ?? null,
          reps: last?.reps ?? null,
          durationSeconds: last?.durationSeconds ?? null,
        })
        .returning()
        .get();
    },

    updateSet(setId: string, patch: SetPatch): void {
      db.update(exerciseSets).set(patch).where(eq(exerciseSets.id, setId)).run();
    },

    removeSet(setId: string): void {
      db.transaction(() => {
        const set = db.select().from(exerciseSets).where(eq(exerciseSets.id, setId)).get();
        if (!set) return;
        db.delete(exerciseSets).where(eq(exerciseSets.id, setId)).run();
        renumber(set.sessionExerciseId);
      });
    },

    /** Numbers for the summary screen, before or after saving. */
    summarize(sessionId: string, now = new Date()): SessionSummary | undefined {
      const session = repository.get(sessionId);
      if (!session) return undefined;
      const allSets = session.exercises.flatMap((item) => item.sets);
      const totals = sessionTotals(allSets);

      let previousVolume: number | null = null;
      if (session.routineId) {
        const last = db
          .select({ id: strengthSessions.id })
          .from(strengthSessions)
          .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
          .where(
            and(
              eq(strengthSessions.routineId, session.routineId),
              finished,
              lt(activities.startedAt, session.startedAt),
            ),
          )
          .orderBy(desc(activities.startedAt))
          .limit(1)
          .get();
        const lastSession = last ? repository.get(last.id) : undefined;
        if (lastSession) {
          previousVolume = sessionTotals(
            lastSession.exercises.flatMap((item) => item.sets),
          ).volumeKg;
        }
      }

      const bests = bestsBefore(
        session.exercises.map((item) => item.exerciseId),
        session.startedAt,
      );
      return {
        ...totals,
        durationMs: (session.endedAt ?? now).getTime() - session.startedAt.getTime(),
        volumeChange: volumeChange(totals.volumeKg, previousVolume),
        records: findRecords(
          session.exercises.map((item) => ({
            exerciseId: item.exerciseId,
            name: item.exercise.name,
            sets: item.sets,
          })),
          bests,
        ),
      };
    },

    /**
     * Saves the session: drops sets that were not done and exercises left empty,
     * stores the end time, the note and any new personal records.
     * A session with no completed set is discarded instead. Returns whether it was saved.
     */
    finish(sessionId: string, note?: string, now = new Date()): boolean {
      return db.transaction(() => {
        const session = repository.get(sessionId);
        if (!session) return false;
        const done = session.exercises.flatMap((item) => item.sets).filter((s) => s.isCompleted);
        if (done.length === 0) {
          repository.discard(sessionId);
          return false;
        }
        for (const item of session.exercises) {
          const pending = item.sets.filter((set) => !set.isCompleted).map((set) => set.id);
          if (pending.length)
            db.delete(exerciseSets).where(inArray(exerciseSets.id, pending)).run();
          if (pending.length === item.sets.length) {
            db.delete(sessionExercises).where(eq(sessionExercises.id, item.id)).run();
          } else {
            renumber(item.id);
          }
        }
        const records = repository.summarize(sessionId, now)?.records ?? [];
        db.update(activities)
          .set({ endedAt: now, note: note?.trim() || null })
          .where(eq(activities.id, session.activityId))
          .run();
        // Rows of a session in progress are never synced. Touching them on finish
        // makes the backup pick up the whole workout in its next run.
        db.update(strengthSessions)
          .set({ updatedAt: now })
          .where(eq(strengthSessions.id, sessionId))
          .run();
        db.update(sessionExercises)
          .set({ updatedAt: now })
          .where(eq(sessionExercises.sessionId, sessionId))
          .run();
        const itemIds = session.exercises.map((item) => item.id);
        if (itemIds.length) {
          db.update(exerciseSets)
            .set({ updatedAt: now })
            .where(inArray(exerciseSets.sessionExerciseId, itemIds))
            .run();
        }
        for (const record of records) {
          db.insert(personalRecords)
            .values({
              exerciseId: record.exerciseId,
              type: record.type,
              value: record.value,
              achievedAt: now,
            })
            .run();
        }
        return true;
      });
    },

    /** Routine of the most recent finished session, to suggest the next one. */
    lastRoutineId(): string | null {
      return (
        db
          .select({ routineId: strengthSessions.routineId })
          .from(strengthSessions)
          .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
          .where(and(finished, isNotNull(strengthSessions.routineId)))
          .orderBy(desc(activities.startedAt))
          .limit(1)
          .get()?.routineId ?? null
      );
    },

    /** Finished sessions that started in [from, to), with their volume. */
    finishedBetween(from: Date, to: Date): FinishedSessionStats[] {
      return db
        .select({ id: strengthSessions.id, activity: activities, routineName: routines.name })
        .from(strengthSessions)
        .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
        .leftJoin(routines, eq(routines.id, strengthSessions.routineId))
        .where(and(finished, gte(activities.startedAt, from), lt(activities.startedAt, to)))
        .orderBy(asc(activities.startedAt))
        .all()
        .map(({ id, activity, routineName }) => {
          const sets = db
            .select({ set: exerciseSets })
            .from(exerciseSets)
            .innerJoin(sessionExercises, eq(sessionExercises.id, exerciseSets.sessionExerciseId))
            .where(eq(sessionExercises.sessionId, id))
            .all()
            .map((row) => row.set);
          return {
            id,
            name: routineName ?? FREE_WORKOUT_NAME,
            startedAt: activity.startedAt,
            endedAt: activity.endedAt ?? activity.startedAt,
            volumeKg: sessionTotals(sets).volumeKg,
          };
        });
    },

    /**
     * Deletes a saved session (soft delete, like other user data), so it leaves
     * the history, stats and records. The personal records it set are removed;
     * they are recognized by their time, which `finish` sets to the session's end,
     * and soft deleted too so the deletion reaches the cloud backup.
     */
    remove(sessionId: string): void {
      db.transaction(() => {
        const row = db
          .select({ activity: activities })
          .from(strengthSessions)
          .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
          .where(eq(strengthSessions.id, sessionId))
          .get();
        if (!row) return;
        db.update(activities)
          .set({ deletedAt: new Date() })
          .where(eq(activities.id, row.activity.id))
          .run();
        if (row.activity.endedAt) {
          db.update(personalRecords)
            .set({ deletedAt: new Date() })
            .where(eq(personalRecords.achievedAt, row.activity.endedAt))
            .run();
        }
      });
    },

    /** Throws the session away, with everything logged in it. */
    discard(sessionId: string): void {
      const session = db
        .select({ activityId: strengthSessions.activityId })
        .from(strengthSessions)
        .where(eq(strengthSessions.id, sessionId))
        .get();
      if (session) db.delete(activities).where(eq(activities.id, session.activityId)).run();
    },
  };

  return repository;
}

export type SessionRepository = ReturnType<typeof createSessionRepository>;
