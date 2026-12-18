import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import { exercises, type Exercise, type NewExercise } from '@/db/schema';
import type { Database } from '@/db/types';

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

    /** Soft delete, so past sessions keep pointing to the exercise. */
    remove(id: string): void {
      db.update(exercises).set({ deletedAt: new Date() }).where(eq(exercises.id, id)).run();
    },
  };
}

export type ExerciseRepository = ReturnType<typeof createExerciseRepository>;
