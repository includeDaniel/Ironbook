import { createTestDatabase } from '@/db/testing';

import { createRoutineRepository } from '@/features/routines/data/routine-repository';

import { createExerciseRepository } from './exercise-repository';

const customInput = {
  name: 'Remada cavalinho',
  primaryMuscle: 'middle back',
  equipment: 'machine',
  measurementType: 'weight_reps' as const,
  instructions: ['Apoie o peito no banco.', 'Puxe até a linha do abdômen.'],
};

function setup() {
  const db = createTestDatabase();
  const repository = createExerciseRepository(db);
  const bench = repository.create({
    name: 'Supino reto',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    equipment: 'barbell',
  });
  const squat = repository.create({
    name: 'Agachamento livre',
    primaryMuscle: 'quadriceps',
    equipment: 'barbell',
  });
  const pushUp = repository.create({
    name: 'Flexão de braço',
    primaryMuscle: 'chest',
    equipment: 'body only',
    measurementType: 'reps',
  });
  return { db, repository, bench, squat, pushUp };
}

describe('exercise repository', () => {
  it('creates exercises with generated ids, defaults and JSON columns', () => {
    const { bench, pushUp } = setup();

    expect(bench.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(bench.secondaryMuscles).toEqual(['triceps', 'shoulders']);
    expect(bench.measurementType).toBe('weight_reps');
    expect(bench.isCustom).toBe(false);
    expect(bench.createdAt).toBeInstanceOf(Date);
    expect(pushUp.secondaryMuscles).toEqual([]);
  });

  it('lists exercises sorted by name', () => {
    const { repository } = setup();

    expect(repository.list().map((e) => e.name)).toEqual([
      'Agachamento livre',
      'Flexão de braço',
      'Supino reto',
    ]);
  });

  it('filters by search text, muscle and equipment', () => {
    const { repository } = setup();

    expect(repository.list({ search: 'supino' }).map((e) => e.name)).toEqual(['Supino reto']);
    expect(repository.list({ search: 'flexao' }).map((e) => e.name)).toEqual(['Flexão de braço']);
    expect(repository.list({ primaryMuscles: ['chest'] })).toHaveLength(2);
    expect(repository.list({ primaryMuscles: ['chest', 'quadriceps'] })).toHaveLength(3);
    expect(repository.list({ primaryMuscles: ['chest'], equipment: 'barbell' })).toHaveLength(1);
  });

  it('hides soft-deleted exercises', () => {
    const { repository, squat } = setup();

    repository.remove(squat.id);

    expect(repository.getById(squat.id)).toBeUndefined();
    expect(repository.list()).toHaveLength(2);
  });

  describe('custom exercises', () => {
    it('creates them marked as custom, with their steps', () => {
      const { repository } = setup();

      const created = repository.createCustom(customInput);

      expect(repository.getById(created.id)).toMatchObject({
        ...customInput,
        isCustom: true,
        sourceId: null,
        images: [],
      });
      expect(repository.list({ search: 'cavalinho' })).toHaveLength(1);
    });

    it('edits custom exercises but never bundled ones', () => {
      const { repository, bench } = setup();
      const created = repository.createCustom(customInput);

      repository.updateCustom(created.id, { ...customInput, name: 'Remada T', equipment: null });
      repository.updateCustom(bench.id, { ...customInput, name: 'Hacked' });

      expect(repository.getById(created.id)).toMatchObject({ name: 'Remada T', equipment: null });
      expect(repository.getById(bench.id)?.name).toBe('Supino reto');
    });

    it('lists names for the duplicate check, leaving out the one being edited', () => {
      const { repository, bench } = setup();

      expect(repository.names().sort()).toEqual(
        ['Agachamento livre', 'Flexão de braço', 'Supino reto'].sort(),
      );
      expect(repository.names(bench.id)).not.toContain('Supino reto');
    });

    it('removes a deleted exercise from the routines that use it', () => {
      const { db, repository, bench } = setup();
      const routines = createRoutineRepository(db);
      const created = repository.createCustom(customInput);
      const routine = routines.create();
      routines.addExercise(routine.id, bench.id);
      routines.addExercise(routine.id, created.id);

      expect(repository.countRoutineUses(created.id)).toBe(1);
      repository.remove(created.id);

      expect(repository.getById(created.id)).toBeUndefined();
      expect(repository.countRoutineUses(created.id)).toBe(0);
      expect(routines.get(routine.id)?.exercises.map((item) => item.exercise.name)).toEqual([
        'Supino reto',
      ]);
    });
  });
});
