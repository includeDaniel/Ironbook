import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Exercise } from '@/db/schema';

import type { RoutineWithExercises } from '../data/routine-repository';
import { RoutineEditorScreen } from './routine-editor-screen';
import { routineRepository, useRoutine } from './use-routines';

jest.mock('./use-routines', () => ({
  useRoutine: jest.fn(),
  routineRepository: {
    rename: jest.fn(),
    updateTargets: jest.fn(),
    moveExercise: jest.fn(),
    removeExercise: jest.fn(),
  },
}));
const mockStartWorkout = jest.fn();
jest.mock('@/features/workouts/ui/use-start-workout', () => ({
  useStartWorkout: () => mockStartWorkout,
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  return { ...actual, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const now = new Date();
const bench = { id: 'bench', name: 'Supino reto com barra' } as Exercise;

const routine: RoutineWithExercises = {
  id: 'r1',
  name: 'Treino A',
  position: 0,
  color: null,
  isArchived: false,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  exercises: [
    {
      id: 'item1',
      routineId: 'r1',
      exerciseId: 'bench',
      position: 0,
      warmupSets: 0,
      prepSets: 0,
      targetSets: 4,
      repsMin: 8,
      repsMax: 12,
      restSeconds: 90,
      note: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      exercise: bench,
    },
  ],
};

describe('RoutineEditorScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useRoutine).mockReturnValue(routine);
  });

  it('shows each exercise with its targets', async () => {
    await render(<RoutineEditorScreen id="r1" />);

    expect(screen.getByDisplayValue('Treino A')).toBeTruthy();
    expect(screen.getByText('1 exercício')).toBeTruthy();
    expect(screen.getByText('4 × 8–12 · descanso 1:30')).toBeTruthy();
  });

  it('edits targets in the sheet and saves them', async () => {
    await render(<RoutineEditorScreen id="r1" />);

    await fireEvent.press(screen.getByText('Supino reto com barra'));
    await fireEvent.press(screen.getByLabelText('Aumentar aquecimento'));
    await fireEvent.press(screen.getByLabelText('Aumentar aquecimento'));
    await fireEvent.press(screen.getByLabelText('Aumentar preparação'));
    await fireEvent.press(screen.getByLabelText('Aumentar séries válidas'));
    await fireEvent.press(screen.getByLabelText('Diminuir descanso'));
    await fireEvent.press(screen.getByText('Salvar'));

    expect(routineRepository.updateTargets).toHaveBeenCalledWith('item1', {
      warmupSets: 2,
      prepSets: 1,
      targetSets: 5,
      repsMin: 8,
      repsMax: 12,
      restSeconds: 75,
    });
  });

  it('renames the routine when editing ends', async () => {
    await render(<RoutineEditorScreen id="r1" />);

    const input = screen.getByLabelText('Nome da ficha');
    await fireEvent.changeText(input, 'Peito e tríceps');
    await fireEvent(input, 'endEditing');

    expect(routineRepository.rename).toHaveBeenCalledWith('r1', 'Peito e tríceps');
  });

  it('starts a workout from the menu', async () => {
    await render(<RoutineEditorScreen id="r1" />);

    await fireEvent.press(screen.getByLabelText('Mais opções'));
    await fireEvent.press(screen.getByText('Iniciar treino'));

    expect(mockStartWorkout).toHaveBeenCalledWith('r1');
  });
});
