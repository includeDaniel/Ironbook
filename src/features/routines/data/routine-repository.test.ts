import { createTestDatabase } from '@/db/testing';
import { createExerciseRepository } from '@/features/exercises/data/exercise-repository';

import { DEFAULT_TARGETS } from '../domain/targets';
import { createRoutineRepository } from './routine-repository';

function setup() {
  const db = createTestDatabase();
  const exercises = createExerciseRepository(db);
  const bench = exercises.create({ name: 'Supino reto', primaryMuscle: 'chest' });
  const fly = exercises.create({ name: 'Crucifixo', primaryMuscle: 'chest' });
  const dips = exercises.create({ name: 'Paralelas', primaryMuscle: 'triceps' });
  return { routines: createRoutineRepository(db), bench, fly, dips };
}

describe('routine repository', () => {
  it('creates routines with sequential names and positions', () => {
    const { routines } = setup();

    const a = routines.create();
    const b = routines.create();
    const custom = routines.create('  Pernas  ');

    expect([a.name, b.name, custom.name]).toEqual(['Treino A', 'Treino B', 'Pernas']);
    expect(routines.list().map((r) => r.name)).toEqual(['Treino A', 'Treino B', 'Pernas']);
  });

  it('adds exercises with default targets and counts them', () => {
    const { routines, bench, fly } = setup();
    const routine = routines.create();

    routines.addExercise(routine.id, bench.id);
    routines.addExercise(routine.id, fly.id);

    const loaded = routines.get(routine.id);
    expect(loaded?.exercises.map((i) => i.exercise.name)).toEqual(['Supino reto', 'Crucifixo']);
    expect(loaded?.exercises[0]).toMatchObject({
      warmupSets: 0,
      prepSets: 0,
      targetSets: 3,
      repsMin: 8,
      repsMax: 12,
      restSeconds: 90,
    });
    expect(routines.list()[0].exerciseCount).toBe(2);
  });

  it('updates targets after normalizing them', () => {
    const { routines, bench } = setup();
    const routine = routines.create();
    const item = routines.addExercise(routine.id, bench.id);

    routines.updateTargets(item.id, {
      warmupSets: 2,
      prepSets: 1,
      targetSets: 4,
      repsMin: 12,
      repsMax: 6,
      restSeconds: 120,
    });

    expect(routines.get(routine.id)?.exercises[0]).toMatchObject({
      warmupSets: 2,
      prepSets: 1,
      targetSets: 4,
      repsMin: 6,
      repsMax: 12,
      restSeconds: 120,
    });
  });

  it('reorders and removes exercises, keeping positions contiguous', () => {
    const { routines, bench, fly, dips } = setup();
    const routine = routines.create();
    routines.addExercise(routine.id, bench.id);
    const flyItem = routines.addExercise(routine.id, fly.id);
    routines.addExercise(routine.id, dips.id);

    routines.moveExercise(flyItem.id, -1);
    routines.moveExercise(flyItem.id, -1); // already first: no-op
    expect(routines.get(routine.id)?.exercises.map((i) => i.exercise.name)).toEqual([
      'Crucifixo',
      'Supino reto',
      'Paralelas',
    ]);

    routines.removeExercise(flyItem.id);
    const remaining = routines.get(routine.id)?.exercises ?? [];
    expect(remaining.map((i) => [i.exercise.name, i.position])).toEqual([
      ['Supino reto', 0],
      ['Paralelas', 1],
    ]);
    expect(routines.list()[0].exerciseCount).toBe(2);
  });

  it('archives, duplicates and deletes routines', () => {
    const { routines, bench } = setup();
    const a = routines.create();
    const item = routines.addExercise(a.id, bench.id);
    routines.updateTargets(item.id, { ...DEFAULT_TARGETS, warmupSets: 2, prepSets: 1 });

    const copy = routines.duplicate(a.id);
    expect(copy?.name).toBe('Treino A (cópia)');
    expect(routines.get(copy!.id)?.exercises).toHaveLength(1);
    expect(routines.get(copy!.id)?.exercises[0]).toMatchObject({ warmupSets: 2, prepSets: 1 });

    routines.setArchived(a.id, true);
    expect(routines.list().map((r) => r.name)).toEqual(['Treino A (cópia)']);
    expect(routines.list({ archived: true }).map((r) => r.name)).toEqual(['Treino A']);
    expect(routines.countArchived()).toBe(1);

    routines.remove(copy!.id);
    expect(routines.list()).toHaveLength(0);
    expect(routines.get(copy!.id)).toBeUndefined();
  });

  it('ignores blank renames', () => {
    const { routines } = setup();
    const routine = routines.create();

    routines.rename(routine.id, '   ');
    routines.rename(routine.id, 'Peito e tríceps');

    expect(routines.get(routine.id)?.name).toBe('Peito e tríceps');
  });
});
