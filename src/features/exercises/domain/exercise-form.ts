import type { Exercise, MeasurementType } from '@/db/schema';

import { normalizeForSearch } from './search';

export const NAME_MAX_LENGTH = 80;

/** What the user fills in to create or edit their own exercise. */
export interface ExerciseFormValues {
  name: string;
  primaryMuscle: string | null;
  /** null means no equipment. */
  equipment: string | null;
  measurementType: MeasurementType;
  /** Free text, one step per line. */
  instructions: string;
}

export type ExerciseFormErrors = Partial<Record<'name' | 'primaryMuscle', string>>;

/** The fields saved to the `exercise` table. */
export interface ExerciseInput {
  name: string;
  primaryMuscle: string;
  equipment: string | null;
  measurementType: MeasurementType;
  instructions: string[];
}

export const MEASUREMENT_OPTIONS: { id: MeasurementType; label: string }[] = [
  { id: 'weight_reps', label: 'Peso e repetições' },
  { id: 'reps', label: 'Só repetições' },
  { id: 'time', label: 'Tempo' },
];

export function emptyExerciseForm(name = ''): ExerciseFormValues {
  return {
    name,
    primaryMuscle: null,
    equipment: null,
    measurementType: 'weight_reps',
    instructions: '',
  };
}

export function exerciseToForm(exercise: Exercise): ExerciseFormValues {
  return {
    name: exercise.name,
    primaryMuscle: exercise.primaryMuscle,
    equipment: exercise.equipment,
    measurementType: exercise.measurementType,
    instructions: exercise.instructions.join('\n'),
  };
}

/**
 * Checks the form. `existingNames` are the names of the other exercises in the
 * library; a name that matches one of them, ignoring case and accents, is refused.
 */
export function validateExerciseForm(
  values: ExerciseFormValues,
  existingNames: readonly string[],
): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = 'Dê um nome ao exercício.';
  else if (name.length > NAME_MAX_LENGTH) errors.name = `Use até ${NAME_MAX_LENGTH} caracteres.`;
  else {
    const normalized = normalizeForSearch(name);
    if (existingNames.some((existing) => normalizeForSearch(existing) === normalized)) {
      errors.name = 'Já existe um exercício com esse nome.';
    }
  }
  if (!values.primaryMuscle) errors.primaryMuscle = 'Escolha o músculo principal.';
  return errors;
}

/** Trims the text and splits the instructions into steps. Call after validating. */
export function formToExerciseInput(values: ExerciseFormValues): ExerciseInput {
  return {
    name: values.name.trim().replace(/\s+/g, ' '),
    primaryMuscle: values.primaryMuscle ?? '',
    equipment: values.equipment,
    measurementType: values.measurementType,
    instructions: values.instructions
      .split('\n')
      .map((step) => step.trim())
      .filter(Boolean),
  };
}
