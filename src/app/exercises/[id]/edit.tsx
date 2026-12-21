import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { exerciseToForm } from '@/features/exercises/domain/exercise-form';
import { ExerciseFormScreen } from '@/features/exercises/ui/exercise-form-screen';
import { exerciseRepository, useExercise } from '@/features/exercises/ui/use-exercises';

/** Edits an exercise made by the user. */
export default function EditExerciseRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = useExercise(id);
  const existingNames = useMemo(() => exerciseRepository.names(id), [id]);

  if (!exercise?.isCustom) {
    return (
      <Screen>
        <ScreenHeader title="Exercício não encontrado" showBack />
      </Screen>
    );
  }

  return (
    <ExerciseFormScreen
      title="Editar exercício"
      submitLabel="Salvar"
      initialValues={exerciseToForm(exercise)}
      existingNames={existingNames}
      onSubmit={(input) => {
        exerciseRepository.updateCustom(exercise.id, input);
        router.back();
      }}
    />
  );
}
