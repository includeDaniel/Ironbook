import { createTestDatabase } from '@/db/testing';

import { createExerciseRepository } from './exercise-repository';

function setup() {
  const repository = createExerciseRepository(createTestDatabase());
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
  return { repository, bench, squat, pushUp };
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
});
