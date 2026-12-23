import { sql } from 'drizzle-orm';

import { exercises } from '@/db/schema';
import type { Database } from '@/db/types';

import seedExercises from './seed-exercises.json';

/** Bundled exercises use the same id on every device, so synced data matches. */
export function bundledExerciseId(sourceId: string): string {
  return `fedb:${sourceId}`;
}

/**
 * Inserts or refreshes the bundled exercises (matched by `source_id`).
 * Safe to run on every app start: user-created exercises are never touched.
 */
export function seedExerciseLibrary(db: Database): void {
  db.transaction((tx) => {
    for (const exercise of seedExercises) {
      tx.insert(exercises)
        .values({ ...exercise, id: bundledExerciseId(exercise.sourceId), isCustom: false })
        .onConflictDoUpdate({
          target: exercises.sourceId,
          set: {
            name: sql`excluded.name`,
            primaryMuscle: sql`excluded.primary_muscle`,
            secondaryMuscles: sql`excluded.secondary_muscles`,
            equipment: sql`excluded.equipment`,
            instructions: sql`excluded.instructions`,
            images: sql`excluded.images`,
          },
        })
        .run();
    }
  });
}
