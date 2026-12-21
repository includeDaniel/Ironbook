import { createTestDatabase } from '@/db/testing';
import { createExerciseRepository } from '@/features/exercises/data/exercise-repository';
import { createSessionRepository } from '@/features/workouts/data/session-repository';

import { createProgressRepository } from './progress-repository';

describe('progress repository', () => {
  it('returns completed sets of saved workouts only', () => {
    const db = createTestDatabase();
    const exercises = createExerciseRepository(db);
    const sessions = createSessionRepository(db);
    const progress = createProgressRepository(db);
    const bench = exercises.create({ name: 'Supino', primaryMuscle: 'chest' });
    const squat = exercises.create({ name: 'Agachamento', primaryMuscle: 'quadriceps' });

    const saved = sessions.start(undefined, new Date('2026-12-15T10:00:00Z'));
    sessions.addExercise(saved, bench.id);
    sessions.addExercise(saved, squat.id);
    const [benchItem, squatItem] = sessions.get(saved)!.exercises;
    sessions.updateSet(benchItem.sets[0].id, { weightKg: 60, reps: 10, isCompleted: true });
    sessions.updateSet(squatItem.sets[0].id, { weightKg: 100, reps: 5, isCompleted: true });
    sessions.finish(saved, undefined, new Date('2026-12-15T11:00:00Z'));

    const open = sessions.start(undefined, new Date('2026-12-16T10:00:00Z'));
    sessions.addExercise(open, bench.id);
    const openSet = sessions.get(open)!.exercises[0].sets[0];
    sessions.updateSet(openSet.id, { weightKg: 70, reps: 10, isCompleted: true });

    const rows = progress.setsBetween(
      new Date('2026-12-01T00:00:00Z'),
      new Date('2027-01-01T00:00:00Z'),
    );
    expect(rows).toEqual([
      expect.objectContaining({ exerciseId: bench.id, primaryMuscle: 'chest', weightKg: 60 }),
      expect.objectContaining({ exerciseId: squat.id, primaryMuscle: 'quadriceps', weightKg: 100 }),
    ]);
    expect(progress.setsOfExercise(bench.id)).toHaveLength(1);
  });
});
