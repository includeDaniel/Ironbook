import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import type { Exercise } from '@/db/schema';
import { ExerciseLibraryScreen } from '@/features/exercises/ui/exercise-library-screen';
import { routineRepository } from '@/features/routines/ui/use-routines';

/** Browses the library, or picks an exercise for a routine when `pickFor` is set. */
export default function ExercisesRoute() {
  const { pickFor } = useLocalSearchParams<{ pickFor?: string }>();

  const addToRoutine = useCallback(
    (exercise: Exercise) => {
      if (!pickFor) return;
      routineRepository.addExercise(pickFor, exercise.id);
      router.back();
    },
    [pickFor],
  );

  const createExercise = useCallback(
    (name: string) =>
      router.push({
        pathname: '/exercises/new',
        params: { ...(name ? { name } : {}), ...(pickFor ? { pickFor } : {}) },
      }),
    [pickFor],
  );

  return (
    <ExerciseLibraryScreen onPick={pickFor ? addToRoutine : undefined} onCreate={createExercise} />
  );
}
