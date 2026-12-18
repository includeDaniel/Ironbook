import { and, asc, eq, isNull, like } from 'drizzle-orm';

import { exercises, type Exercise, type NewExercise } from '@/db/schema';
import type { Database } from '@/db/types';

export interface ExerciseFilter {
  search?: string;
  primaryMuscle?: string;
  equipment?: string;
}

export function createExerciseRepository(db: Database) {
  return {
    list(filter: ExerciseFilter = {}): Exercise[] {
      const conditions = [isNull(exercises.deletedAt)];
      if (filter.search) conditions.push(like(exercises.name, `%${filter.search.trim()}%`));
      if (filter.primaryMuscle) conditions.push(eq(exercises.primaryMuscle, filter.primaryMuscle));
      if (filter.equipment) conditions.push(eq(exercises.equipment, filter.equipment));

      return db
        .select()
        .from(exercises)
        .where(and(...conditions))
        .orderBy(asc(exercises.name))
        .all();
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
