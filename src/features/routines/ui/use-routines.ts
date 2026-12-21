import { useMemo } from 'react';

import { db } from '@/db/client';
import { useDatabaseVersion } from '@/db/use-database-version';

import { createRoutineRepository } from '../data/routine-repository';

export const routineRepository = createRoutineRepository(db);

export function useRoutines({ archived = false }: { archived?: boolean } = {}) {
  const version = useDatabaseVersion();
  return useMemo(
    () => ({
      routines: routineRepository.list({ archived }),
      archivedCount: routineRepository.countArchived(),
    }),
    // `version` re-runs the query after writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [archived, version],
  );
}

export function useRoutine(id: string) {
  const version = useDatabaseVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => routineRepository.get(id), [id, version]);
}
