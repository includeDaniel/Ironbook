import { useMemo } from 'react';

import { db } from '@/db/client';
import { useDatabaseVersion } from '@/db/use-database-version';
import { WEEK_STARTS_ON } from '@/features/home/use-home';
import { volumeChange } from '@/features/workouts/domain/summary';

import { createProgressRepository } from '../data/progress-repository';
import {
  exerciseOverview,
  exerciseSessions,
  previousPeriod,
  rangeBuckets,
  setsByMuscleGroup,
  totalVolume,
  volumeByBucket,
  workoutsPerWeek,
  type ProgressRange,
} from '../domain/progress';

export const progressRepository = createProgressRepository(db);

export function useProgress(range: ProgressRange, today: Date) {
  const version = useDatabaseVersion();
  const day = today.toDateString();
  return useMemo(
    () => {
      const buckets = rangeBuckets(range, today, WEEK_STARTS_ON);
      const from = buckets[0].start;
      const to = buckets[buckets.length - 1].end;
      const rows = progressRepository.setsBetween(from, to);
      const before = previousPeriod(buckets);
      const previousRows = progressRepository.setsBetween(before.start, before.end);

      return {
        buckets,
        volumes: volumeByBucket(rows, buckets),
        workoutsPerWeek: workoutsPerWeek(rows, buckets),
        volumeChange: volumeChange(totalVolume(rows), totalVolume(previousRows)),
        muscleGroups: setsByMuscleGroup(rows),
        exercises: exerciseOverview(rows),
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, day, version],
  );
}

export function useExerciseProgress(exerciseId: string) {
  const version = useDatabaseVersion();
  return useMemo(
    () => exerciseSessions(progressRepository.setsOfExercise(exerciseId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exerciseId, version],
  );
}
