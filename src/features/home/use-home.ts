import { useMemo } from 'react';

import { useDatabaseVersion } from '@/db/use-database-version';
import { routineRepository } from '@/features/routines/ui/use-routines';
import { sessionRepository } from '@/features/workouts/ui/use-sessions';

import { nextRoutineId } from './domain/next-workout';
import { startOfWeek } from './domain/week';

/** Weeks start on Monday (the `settings` default) until there is a settings screen. */
export const WEEK_STARTS_ON = 1;

/** Everything the home screen shows: the workout in progress or the next one, and this week. */
export function useHome(today: Date) {
  const version = useDatabaseVersion();
  const day = today.toDateString();
  return useMemo(
    () => {
      const activeId = sessionRepository.getActiveId();
      const active = activeId ? sessionRepository.get(activeId) : undefined;
      const routineIds = routineRepository.list().map((routine) => routine.id);
      const nextId = nextRoutineId(routineIds, sessionRepository.lastRoutineId());
      const from = startOfWeek(today, WEEK_STARTS_ON);
      const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
      return {
        active,
        next: nextId ? routineRepository.get(nextId) : undefined,
        week: sessionRepository.finishedBetween(from, to),
      };
    },
    // Recomputed after writes (`version`) and when the day changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version, day],
  );
}
