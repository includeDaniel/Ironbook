import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { ChipGroup } from '@/components/chip-group';
import { KeyboardDoneButton, useKeyboardVisible } from '@/components/keyboard';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { TextField } from '@/components/text-field';
import { spacing } from '@/theme';

import {
  formToExerciseInput,
  MEASUREMENT_OPTIONS,
  NAME_MAX_LENGTH,
  validateExerciseForm,
  type ExerciseFormErrors,
  type ExerciseFormValues,
  type ExerciseInput,
} from '../domain/exercise-form';
import { EQUIPMENT_OPTIONS, MUSCLE_OPTIONS } from '../domain/labels';

export interface ExerciseFormScreenProps {
  title: string;
  submitLabel: string;
  initialValues: ExerciseFormValues;
  /** Names already in the library, for the duplicate check. */
  existingNames: readonly string[];
  onSubmit: (input: ExerciseInput) => void;
}

/** Creates or edits an exercise made by the user. */
export function ExerciseFormScreen({
  title,
  submitLabel,
  initialValues,
  existingNames,
  onSubmit,
}: ExerciseFormScreenProps) {
  const [values, setValues] = useState(initialValues);
  // Errors show only after the first save attempt, then follow each change.
  const [errors, setErrors] = useState<ExerciseFormErrors | null>(null);
  const keyboardVisible = useKeyboardVisible();

  const update = (patch: Partial<ExerciseFormValues>) => {
    const next = { ...values, ...patch };
    setValues(next);
    if (errors) setErrors(validateExerciseForm(next, existingNames));
  };

  const submit = () => {
    const found = validateExerciseForm(values, existingNames);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(formToExerciseInput(values));
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            title={title}
            showBack
            right={keyboardVisible ? <KeyboardDoneButton /> : undefined}
          />
          <TextField
            label="Nome"
            value={values.name}
            onChangeText={(name) => update({ name })}
            placeholder="Ex.: Remada cavalinho"
            maxLength={NAME_MAX_LENGTH + 10}
            autoCapitalize="sentences"
            returnKeyType="done"
            error={errors?.name}
          />
          <ChipGroup
            label="Músculo principal"
            options={MUSCLE_OPTIONS}
            value={values.primaryMuscle}
            onChange={(primaryMuscle) => update({ primaryMuscle })}
            error={errors?.primaryMuscle}
          />
          <ChipGroup
            label="Equipamento (opcional)"
            options={EQUIPMENT_OPTIONS}
            value={values.equipment}
            onChange={(equipment) => update({ equipment })}
            allowNone
          />
          <ChipGroup
            label="Como registrar"
            options={MEASUREMENT_OPTIONS}
            value={values.measurementType}
            onChange={(measurementType) =>
              update({ measurementType: measurementType ?? values.measurementType })
            }
          />
          <TextField
            label="Como fazer (opcional)"
            value={values.instructions}
            onChangeText={(instructions) => update({ instructions })}
            placeholder="Um passo por linha"
            multiline
          />
          <Button label={submitLabel} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
});
