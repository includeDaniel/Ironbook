import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import type { Exercise } from '@/db/schema';
import { ExerciseLibraryScreen } from '@/features/exercises/ui/exercise-library-screen';
import { routineRepository } from '@/features/routines/ui/use-routines';
import { sessionRepository } from '@/features/workouts/ui/use-sessions';

/**
 * Browses the library, or picks an exercise: for a routine when `pickFor` is set,
 * for a workout in progress when `pickForSession` is set.
 */
export default function ExercisesRoute() {
  const { pickFor, pickForSession } = useLocalSearchParams<{
    pickFor?: string;
    pickForSession?: string;
  }>();
  const picking = Boolean(pickFor || pickForSession);

  const addPicked = useCallback(
    (exercise: Exercise) => {
      if (pickFor) routineRepository.addExercise(pickFor, exercise.id);
      else if (pickForSession) sessionRepository.addExercise(pickForSession, exercise.id);
      router.back();
    },
    [pickFor, pickForSession],
  );

  const createExercise = useCallback(
    (name: string) =>
      router.push({
        pathname: '/exercises/new',
        params: {
          ...(name ? { name } : {}),
          ...(pickFor ? { pickFor } : {}),
          ...(pickForSession ? { pickForSession } : {}),
        },
      }),
    [pickFor, pickForSession],
  );

  return (
    <ExerciseLibraryScreen onPick={picking ? addPicked : undefined} onCreate={createExercise} />
  );
}
