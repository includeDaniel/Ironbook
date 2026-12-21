import { and, asc, count, eq, inArray, isNull } from 'drizzle-orm';

import { exercises, routineExercises, type Exercise, type NewExercise } from '@/db/schema';
import type { Database } from '@/db/types';

import type { ExerciseInput } from '../domain/exercise-form';
import { matchesSearch } from '../domain/search';

export interface ExerciseFilter {
  /** Accent- and case-insensitive match on the name. */
  search?: string;
  primaryMuscles?: readonly string[];
  equipment?: string;
}

export function createExerciseRepository(db: Database) {
  return {
    list(filter: ExerciseFilter = {}): Exercise[] {
      const conditions = [isNull(exercises.deletedAt)];
      if (filter.primaryMuscles?.length) {
        conditions.push(inArray(exercises.primaryMuscle, [...filter.primaryMuscles]));
      }
      if (filter.equipment) conditions.push(eq(exercises.equipment, filter.equipment));

      const rows = db
        .select()
        .from(exercises)
        .where(and(...conditions))
        .orderBy(asc(exercises.name))
        .all();
      // Filtered in JS: SQLite's LIKE can't ignore accents. The library is small.
      const { search } = filter;
      return search ? rows.filter((row) => matchesSearch(row.name, search)) : rows;
    },

    getById(id: string): Exercise | undefined {
      return db
        .select()
        .from(exercises)
        .where(and(eq(exercises.id, id), isNull(exercises.deletedAt)))
        .get();
    },

    create(input: NewExercise): Exercise {
      return db.insert(exercises).values(input).returning().get();
    },

    /** Names of the exercises in the library, optionally leaving one out (the one being edited). */
    names(exceptId?: string): string[] {
      return db
        .select({ id: exercises.id, name: exercises.name })
        .from(exercises)
        .where(isNull(exercises.deletedAt))
        .all()
        .filter((row) => row.id !== exceptId)
        .map((row) => row.name);
    },

    /** Adds an exercise made by the user. */
    createCustom(input: ExerciseInput): Exercise {
      return db
        .insert(exercises)
        .values({ ...input, isCustom: true })
        .returning()
        .get();
    },

    /** Edits an exercise made by the user. Bundled exercises are left untouched. */
    updateCustom(id: string, input: ExerciseInput): void {
      db.update(exercises)
        .set(input)
        .where(and(eq(exercises.id, id), eq(exercises.isCustom, true)))
        .run();
    },

    /**
     * Soft delete, so past sessions keep pointing to the exercise.
     * It also leaves every routine, since routines only plan future workouts.
     */
    remove(id: string): void {
      db.transaction(() => {
        const deletedAt = new Date();
        db.update(exercises).set({ deletedAt }).where(eq(exercises.id, id)).run();
        db.update(routineExercises)
          .set({ deletedAt })
          .where(and(eq(routineExercises.exerciseId, id), isNull(routineExercises.deletedAt)))
          .run();
      });
    },

    /** How many active routine entries use the exercise, to warn before deleting it. */
    countRoutineUses(id: string): number {
      return (
        db
          .select({ value: count() })
          .from(routineExercises)
          .where(and(eq(routineExercises.exerciseId, id), isNull(routineExercises.deletedAt)))
          .get()?.value ?? 0
      );
    },
  };
}

export type ExerciseRepository = ReturnType<typeof createExerciseRepository>;
