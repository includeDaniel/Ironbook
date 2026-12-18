import { useMemo } from 'react';

import { db } from '@/db/client';

import { createExerciseRepository, type ExerciseFilter } from '../data/exercise-repository';

const repository = createExerciseRepository(db);

export function useExercises(filter: ExerciseFilter) {
  const { search, primaryMuscles, equipment } = filter;
  return useMemo(
    () => repository.list({ search, primaryMuscles, equipment }),
    [search, primaryMuscles, equipment],
  );
}

export function useExercise(id: string) {
  return useMemo(() => repository.getById(id), [id]);
}
