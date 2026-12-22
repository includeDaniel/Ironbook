import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { RoutineWithExercises } from '@/features/routines/data/routine-repository';
import type { SessionDetail } from '@/features/workouts/data/session-repository';

import { HomeScreen } from './home-screen';
import { useHome } from './use-home';

const mockStartWorkout = jest.fn();
jest.mock('./use-home', () => ({ useHome: jest.fn(), WEEK_STARTS_ON: 1 }));
jest.mock('@/features/workouts/ui/use-start-workout', () => ({
  useStartWorkout: () => mockStartWorkout,
}));
jest.mock('@/features/workouts/ui/use-sessions', () => ({
  useNow: () => new Date(2026, 11, 17, 15, 0),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

const item = (id: string, name: string) => ({
  id,
  exercise: { name },
  warmupSets: 0,
  prepSets: 0,
  targetSets: 4,
  repsMin: 8,
  repsMax: 12,
  restSeconds: 90,
});

const routineB = {
  id: 'b',
  name: 'Treino B',
  exercises: [
    item('1', 'Puxada frontal'),
    item('2', 'Remada curvada'),
    item('3', 'Rosca direta'),
    item('4', 'Rosca martelo'),
  ],
} as unknown as RoutineWithExercises;

const mockUseHome = jest.mocked(useHome);

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('HomeScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('suggests the next routine and starts it', async () => {
    mockUseHome.mockReturnValue({
      active: undefined,
      next: routineB,
      week: [
        {
          id: 's1',
          name: 'Treino A',
          startedAt: new Date(2026, 11, 15, 18),
          endedAt: new Date(2026, 11, 15, 19, 5),
          volumeKg: 6200,
        },
      ],
    });
    await render(<HomeScreen />);

    expect(screen.getByText('Quinta, 17 de dezembro')).toBeTruthy();
    expect(screen.getByText('Boa tarde')).toBeTruthy();
    expect(screen.getByText('Treino B')).toBeTruthy();
    expect(screen.getByText('+ 1 exercício')).toBeTruthy();
    expect(screen.getByText('1 treino')).toBeTruthy();
    expect(screen.getByText('6.200 kg')).toBeTruthy();
    expect(screen.getByText('1 h 05')).toBeTruthy();

    await fireEvent.press(screen.getByText('Iniciar treino'));
    expect(mockStartWorkout).toHaveBeenCalledWith('b');

    await fireEvent.press(screen.getByText('Começar treino livre'));
    expect(mockStartWorkout).toHaveBeenLastCalledWith();
  });

  it('offers to continue a workout in progress', async () => {
    mockUseHome.mockReturnValue({
      active: {
        id: 's2',
        routineId: 'b',
        name: 'Treino B',
        startedAt: new Date(2026, 11, 17, 14, 30),
        exercises: [],
      } as unknown as SessionDetail,
      next: routineB,
      week: [],
    });
    await render(<HomeScreen />);

    expect(screen.getByText('Treino em andamento')).toBeTruthy();
    expect(screen.queryByText('Começar treino livre')).toBeNull();
    await fireEvent.press(screen.getByText('Continuar treino'));
    expect(mockStartWorkout).toHaveBeenCalledWith('b');
  });

  it('asks for a first routine when there is none', async () => {
    mockUseHome.mockReturnValue({ active: undefined, next: undefined, week: [] });
    await render(<HomeScreen />);

    expect(screen.getByText('Monte sua primeira ficha')).toBeTruthy();
    expect(screen.getByText('0 kg')).toBeTruthy();
  });

  it('opens the settings', async () => {
    mockUseHome.mockReturnValue({ active: undefined, next: undefined, week: [] });
    await render(<HomeScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Ajustes' }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });
});
