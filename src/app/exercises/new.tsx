import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { emptyExerciseForm } from '@/features/exercises/domain/exercise-form';
import { ExerciseFormScreen } from '@/features/exercises/ui/exercise-form-screen';
import { exerciseRepository } from '@/features/exercises/ui/use-exercises';
import { routineRepository } from '@/features/routines/ui/use-routines';
import { sessionRepository } from '@/features/workouts/ui/use-sessions';

/**
 * Creates an exercise. Coming from a picker (`pickFor` for a routine,
 * `pickForSession` for a workout in progress), the new exercise is added there
 * and both screens close.
 */
export default function NewExerciseRoute() {
  const { name, pickFor, pickForSession } = useLocalSearchParams<{
    name?: string;
    pickFor?: string;
    pickForSession?: string;
  }>();
  const existingNames = useMemo(() => exerciseRepository.names(), []);

  return (
    <ExerciseFormScreen
      title="Novo exercício"
      submitLabel={
        pickFor
          ? 'Criar e adicionar à ficha'
          : pickForSession
            ? 'Criar e adicionar ao treino'
            : 'Criar exercício'
      }
      initialValues={emptyExerciseForm(name ?? '')}
      existingNames={existingNames}
      onSubmit={(input) => {
        const exercise = exerciseRepository.createCustom(input);
        if (pickFor || pickForSession) {
          if (pickFor) routineRepository.addExercise(pickFor, exercise.id);
          else if (pickForSession) sessionRepository.addExercise(pickForSession, exercise.id);
          // Closes this form and the picker, back to the routine or the workout.
          router.dismiss(2);
        } else {
          router.replace({ pathname: '/exercises/[id]', params: { id: exercise.id } });
        }
      }}
    />
  );
}
