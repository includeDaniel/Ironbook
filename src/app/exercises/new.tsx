import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { emptyExerciseForm } from '@/features/exercises/domain/exercise-form';
import { ExerciseFormScreen } from '@/features/exercises/ui/exercise-form-screen';
import { exerciseRepository } from '@/features/exercises/ui/use-exercises';
import { routineRepository } from '@/features/routines/ui/use-routines';

/**
 * Creates an exercise. With `pickFor` (coming from a routine's picker), the new
 * exercise is added to that routine and both screens close.
 */
export default function NewExerciseRoute() {
  const { name, pickFor } = useLocalSearchParams<{ name?: string; pickFor?: string }>();
  const existingNames = useMemo(() => exerciseRepository.names(), []);

  return (
    <ExerciseFormScreen
      title="Novo exercício"
      submitLabel={pickFor ? 'Criar e adicionar à ficha' : 'Criar exercício'}
      initialValues={emptyExerciseForm(name ?? '')}
      existingNames={existingNames}
      onSubmit={(input) => {
        const exercise = exerciseRepository.createCustom(input);
        if (pickFor) {
          routineRepository.addExercise(pickFor, exercise.id);
          // Closes this form and the picker, back to the routine.
          router.dismiss(2);
        } else {
          router.replace({ pathname: '/exercises/[id]', params: { id: exercise.id } });
        }
      }}
    />
  );
}
