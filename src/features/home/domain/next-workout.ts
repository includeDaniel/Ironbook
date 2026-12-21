import type { RoutineWithExercises } from '@/features/routines/data/routine-repository';

/** Seconds a working set takes, besides the rest, for the time estimate. */
const SECONDS_PER_SET = 40;

/**
 * The routine to do next: the one after the last routine trained, in list order,
 * wrapping around (A → B → C → A). The first routine when nothing was trained yet.
 */
export function nextRoutineId(
  routineIds: readonly string[],
  lastRoutineId: string | null,
): string | undefined {
  if (routineIds.length === 0) return undefined;
  const last = lastRoutineId ? routineIds.indexOf(lastRoutineId) : -1;
  return routineIds[(last + 1) % routineIds.length];
}

/** Rough duration of a routine in minutes, rounded to 5: sets × (work + rest). */
export function estimateMinutes(routine: Pick<RoutineWithExercises, 'exercises'>): number {
  const seconds = routine.exercises.reduce((total, item) => {
    const sets = item.warmupSets + item.prepSets + item.targetSets;
    return total + sets * (SECONDS_PER_SET + (item.restSeconds ?? 60));
  }, 0);
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

/** "Bom dia", "Boa tarde" or "Boa noite" for the hour. */
export function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}
