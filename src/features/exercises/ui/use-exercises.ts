import { useMemo } from 'react';

import { db } from '@/db/client';
import { useDatabaseVersion } from '@/db/use-database-version';

import { createExerciseRepository, type ExerciseFilter } from '../data/exercise-repository';

/** Shared repository for screens and routes that write exercises. */
export const exerciseRepository = createExerciseRepository(db);
const repository = exerciseRepository;

export function useExercises(filter: ExerciseFilter) {
  const { search, primaryMuscles, equipment } = filter;
  const version = useDatabaseVersion();
  return useMemo(
    () => repository.list({ search, primaryMuscles, equipment }),
    // `version` re-runs the query after writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, primaryMuscles, equipment, version],
  );
}

export function useExercise(id: string) {
  const version = useDatabaseVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => repository.getById(id), [id, version]);
}
