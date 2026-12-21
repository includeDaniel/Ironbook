import {
  emptyExerciseForm,
  exerciseToForm,
  formToExerciseInput,
  validateExerciseForm,
  NAME_MAX_LENGTH,
} from './exercise-form';

const valid = { ...emptyExerciseForm('Remada cavalinho'), primaryMuscle: 'middle back' };

describe('validateExerciseForm', () => {
  it('accepts a named exercise with a main muscle', () => {
    expect(validateExerciseForm(valid, ['Supino reto'])).toEqual({});
  });

  it('requires a name and a main muscle', () => {
    expect(validateExerciseForm(emptyExerciseForm('   '), [])).toEqual({
      name: 'Dê um nome ao exercício.',
      primaryMuscle: 'Escolha o músculo principal.',
    });
  });

  it('refuses names that are too long', () => {
    const name = 'a'.repeat(NAME_MAX_LENGTH + 1);
    expect(validateExerciseForm({ ...valid, name }, []).name).toBe(
      `Use até ${NAME_MAX_LENGTH} caracteres.`,
    );
  });

  it('refuses a name already in the library, ignoring case and accents', () => {
    expect(
      validateExerciseForm({ ...valid, name: ' flexao de BRACO ' }, ['Flexão de braço']),
    ).toEqual({ name: 'Já existe um exercício com esse nome.' });
  });
});

describe('formToExerciseInput', () => {
  it('trims the name and turns each non-empty line into a step', () => {
    expect(
      formToExerciseInput({
        ...valid,
        name: '  Remada   cavalinho ',
        equipment: 'machine',
        instructions: 'Apoie o peito.\n\n  Puxe até o abdômen.  \n',
      }),
    ).toEqual({
      name: 'Remada cavalinho',
      primaryMuscle: 'middle back',
      equipment: 'machine',
      measurementType: 'weight_reps',
      instructions: ['Apoie o peito.', 'Puxe até o abdômen.'],
    });
  });
});

describe('exerciseToForm', () => {
  it('joins the steps back into lines', () => {
    const now = new Date();
    expect(
      exerciseToForm({
        id: 'x',
        sourceId: null,
        name: 'Prancha',
        primaryMuscle: 'abdominals',
        secondaryMuscles: [],
        equipment: null,
        measurementType: 'time',
        instructions: ['Apoie os antebraços.', 'Mantenha o corpo reto.'],
        images: [],
        videoUrl: null,
        isCustom: true,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      }),
    ).toEqual({
      name: 'Prancha',
      primaryMuscle: 'abdominals',
      equipment: null,
      measurementType: 'time',
      instructions: 'Apoie os antebraços.\nMantenha o corpo reto.',
    });
  });
});
