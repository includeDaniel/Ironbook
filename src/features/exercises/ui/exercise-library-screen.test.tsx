import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { Exercise } from '@/db/schema';

import { ExerciseLibraryScreen } from './exercise-library-screen';
import { useExercises } from './use-exercises';

jest.mock('./use-exercises', () => ({ useExercises: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
}));

function exercise(overrides: Partial<Exercise>): Exercise {
  return {
    id: 'id',
    sourceId: null,
    name: 'Exercício',
    primaryMuscle: 'chest',
    secondaryMuscles: [],
    equipment: 'barbell',
    measurementType: 'weight_reps',
    instructions: [],
    images: [],
    videoUrl: null,
    isCustom: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  };
}

const mockUseExercises = jest.mocked(useExercises);

describe('ExerciseLibraryScreen', () => {
  beforeEach(() => {
    mockUseExercises.mockReturnValue([
      exercise({ id: 'bench', name: 'Supino reto com barra' }),
      exercise({
        id: 'squat',
        name: 'Leg press',
        primaryMuscle: 'quadriceps',
        equipment: 'machine',
      }),
    ]);
  });

  it('lists exercises with muscle and equipment in Portuguese', async () => {
    await render(<ExerciseLibraryScreen />);

    expect(screen.getByText('2 exercícios')).toBeTruthy();
    expect(screen.getByText('Supino reto com barra')).toBeTruthy();
    expect(screen.getByText('Quadríceps · Máquina')).toBeTruthy();
  });

  it('passes search text and the selected muscle group to the query', async () => {
    await render(<ExerciseLibraryScreen />);

    await fireEvent.changeText(screen.getByPlaceholderText('Buscar exercício'), 'supino');
    await fireEvent.press(screen.getByText('Costas'));

    expect(mockUseExercises).toHaveBeenLastCalledWith({
      search: 'supino',
      primaryMuscles: ['lats', 'middle back', 'lower back', 'traps'],
    });
  });

  it('opens the exercise detail', async () => {
    await render(<ExerciseLibraryScreen />);

    await fireEvent.press(screen.getByText('Leg press'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/exercises/[id]',
      params: { id: 'squat' },
    });
  });

  it('creates an exercise from the header or from an empty search', async () => {
    const onCreate = jest.fn();
    await render(<ExerciseLibraryScreen onCreate={onCreate} />);

    await fireEvent.press(screen.getByLabelText('Criar exercício'));
    expect(onCreate).toHaveBeenLastCalledWith('');

    mockUseExercises.mockReturnValue([]);
    await fireEvent.changeText(screen.getByPlaceholderText('Buscar exercício'), ' Remada T ');
    await fireEvent.press(screen.getByText('Criar “Remada T”'));
    expect(onCreate).toHaveBeenLastCalledWith('Remada T');
  });
});
