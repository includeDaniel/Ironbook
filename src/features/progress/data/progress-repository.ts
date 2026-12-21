import { and, asc, eq, gte, isNotNull, isNull, lt } from 'drizzle-orm';

import {
  activities,
  exerciseSets,
  exercises,
  sessionExercises,
  strengthSessions,
} from '@/db/schema';
import type { Database } from '@/db/types';

import type { SetRow } from '../domain/progress';

export function createProgressRepository(db: Database) {
  function completedSets(conditions: ReturnType<typeof and>[]): SetRow[] {
    return db
      .select({
        sessionId: strengthSessions.id,
        startedAt: activities.startedAt,
        exerciseId: exercises.id,
        exerciseName: exercises.name,
        primaryMuscle: exercises.primaryMuscle,
        type: exerciseSets.type,
        weightKg: exerciseSets.weightKg,
        reps: exerciseSets.reps,
      })
      .from(exerciseSets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, exerciseSets.sessionExerciseId))
      .innerJoin(strengthSessions, eq(strengthSessions.id, sessionExercises.sessionId))
      .innerJoin(activities, eq(activities.id, strengthSessions.activityId))
      .innerJoin(exercises, eq(exercises.id, sessionExercises.exerciseId))
      .where(
        and(
          isNotNull(activities.endedAt),
          isNull(activities.deletedAt),
          eq(exerciseSets.isCompleted, true),
          ...conditions,
        ),
      )
      .orderBy(asc(activities.startedAt), asc(exerciseSets.setNumber))
      .all();
  }

  return {
    /** Completed sets of saved workouts that started in [from, to). */
    setsBetween(from: Date, to: Date): SetRow[] {
      return completedSets([gte(activities.startedAt, from), lt(activities.startedAt, to)]);
    },

    /** Every completed set of one exercise, oldest first. */
    setsOfExercise(exerciseId: string): SetRow[] {
      return completedSets([eq(exercises.id, exerciseId)]);
    },
  };
}

export type ProgressRepository = ReturnType<typeof createProgressRepository>;
