import { eq } from 'drizzle-orm';

import { exercises } from '@/db/schema';
import { createTestDatabase } from '@/db/testing';

import { createExerciseRepository } from './exercise-repository';
import { seedExerciseLibrary } from './seed';
import seedExercises from './seed-exercises.json';

describe('seedExerciseLibrary', () => {
  it('loads the 100 bundled exercises', () => {
    const db = createTestDatabase();

    seedExerciseLibrary(db);

    const all = createExerciseRepository(db).list();
    expect(seedExercises).toHaveLength(100);
    expect(all).toHaveLength(100);
    expect(all.every((exercise) => exercise.images.length > 0)).toBe(true);
    expect(all.every((exercise) => exercise.id === `fedb:${exercise.sourceId}`)).toBe(true);
  });

  it('ships step-by-step instructions in Portuguese', () => {
    for (const exercise of seedExercises) {
      expect(exercise.instructions.length).toBeGreaterThan(0);
      // Leftover English from free-exercise-db would show common words like these.
      expect(exercise.instructions.join(' ')).not.toMatch(/\b(the|your|with|and)\b/i);
    }
  });

  it('is idempotent and keeps ids stable', () => {
    const db = createTestDatabase();
    seedExerciseLibrary(db);
    const before = db.select({ id: exercises.id }).from(exercises).all();

    seedExerciseLibrary(db);

    expect(db.select({ id: exercises.id }).from(exercises).all()).toEqual(before);
  });

  it('refreshes seed data without touching custom exercises', () => {
    const db = createTestDatabase();
    const repository = createExerciseRepository(db);
    seedExerciseLibrary(db);
    const [first] = seedExercises;
    db.update(exercises)
      .set({ name: 'Nome antigo' })
      .where(eq(exercises.sourceId, first.sourceId))
      .run();
    const custom = repository.create({
      name: 'Meu exercício',
      primaryMuscle: 'chest',
      isCustom: true,
    });

    seedExerciseLibrary(db);

    const refreshed = db
      .select()
      .from(exercises)
      .where(eq(exercises.sourceId, first.sourceId))
      .get();
    expect(refreshed?.name).toBe(first.name);
    expect(repository.getById(custom.id)?.name).toBe('Meu exercício');
  });
});
