import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { ExerciseSet } from '@/db/schema';

import type { SessionDetail, SessionExerciseDetail } from '../data/session-repository';
import { LiveSessionScreen } from './live-session-screen';
import { restTimer } from './rest-timer';
import { sessionRepository, useSession } from './use-sessions';

jest.mock('./use-sessions', () => ({
  useSession: jest.fn(),
  useNow: () => new Date('2026-12-21T10:32:15Z'),
  sessionRepository: { updateSet: jest.fn(), addSet: jest.fn(), removeSet: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  return { ...actual, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const now = new Date();
let setCount = 0;
function set(overrides: Partial<ExerciseSet>): ExerciseSet {
  setCount += 1;
  return {
    id: `set${setCount}`,
    sessionExerciseId: 'se1',
    setNumber: setCount,
    weightKg: null,
    reps: null,
    durationSeconds: null,
    rpe: null,
    type: 'normal',
    isCompleted: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

function exercise(id: string, name: string, sets: ExerciseSet[]): SessionExerciseDetail {
  return {
    id,
    sessionId: 's1',
    exerciseId: id,
    position: 0,
    targetRepsMin: 8,
    targetRepsMax: 12,
    restSeconds: 90,
    note: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    exercise: { id, name, measurementType: 'weight_reps' } as SessionExerciseDetail['exercise'],
    sets,
    previous: [
      { type: 'warmup', weightKg: 20, reps: 15 },
      { type: 'normal', weightKg: 60, reps: 10 },
      { type: 'normal', weightKg: 60, reps: 9 },
    ],
  };
}

function session(): SessionDetail {
  setCount = 0;
  return {
    id: 's1',
    activityId: 'a1',
    routineId: 'r1',
    name: 'Treino A',
    startedAt: new Date('2026-12-21T10:00:00Z'),
    endedAt: null,
    note: null,
    exercises: [
      exercise('bench', 'Supino reto com barra', [
        set({ type: 'warmup', weightKg: 20, reps: 15, isCompleted: true }),
        set({ weightKg: 62.5 }),
        set({}),
      ]),
      exercise('incline', 'Supino inclinado com halteres', [set({})]),
    ],
  };
}

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('LiveSessionScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    restTimer.stop();
    jest.mocked(useSession).mockReturnValue(session());
  });

  it('shows the elapsed time, progress and the first unfinished exercise', async () => {
    await render(<LiveSessionScreen id="s1" />);

    expect(screen.getByText('Treino A')).toBeTruthy();
    expect(screen.getByText('32:15 · 1 de 4 séries')).toBeTruthy();
    expect(screen.getByText('Supino reto com barra')).toBeTruthy();
    expect(screen.getByText('1 de 2 · meta 2 × 8–12 · descanso 1:30')).toBeTruthy();
    expect(screen.getByLabelText('Série A')).toBeTruthy();
    expect(screen.getByText('60 × 10')).toBeTruthy();
    expect(screen.getByText('A seguir')).toBeTruthy();
  });

  it('completes a set with what was typed, falling back to last time, and starts the rest', async () => {
    await render(<LiveSessionScreen id="s1" />);

    await fireEvent.changeText(screen.getByLabelText('Repetições da série 1'), '10');
    await fireEvent.press(screen.getByLabelText('Série 1 feita'));
    expect(sessionRepository.updateSet).toHaveBeenCalledWith('set2', {
      weightKg: 62.5,
      reps: 10,
      isCompleted: true,
    });

    await fireEvent.press(screen.getByLabelText('Série 2 feita'));
    expect(sessionRepository.updateSet).toHaveBeenLastCalledWith('set3', {
      weightKg: 60,
      reps: 9,
      isCompleted: true,
    });
    expect(restTimer.get()?.durationSeconds).toBe(90);
    expect(screen.getByText('Descanso')).toBeTruthy();
  });

  it('commits a typed weight with a decimal comma when editing ends', async () => {
    await render(<LiveSessionScreen id="s1" />);

    const input = screen.getByLabelText('Peso da série 2');
    await fireEvent.changeText(input, '65,5');
    await fireEvent(input, 'endEditing');

    expect(sessionRepository.updateSet).toHaveBeenCalledWith('set3', { weightKg: 65.5 });
  });

  it('adds sets, moves to the next exercise and opens the summary', async () => {
    await render(<LiveSessionScreen id="s1" />);

    await fireEvent.press(screen.getByText('Adicionar série'));
    expect(sessionRepository.addSet).toHaveBeenCalledWith('bench');

    await fireEvent.press(screen.getByText('Supino inclinado com halteres'));
    expect(screen.getByText('2 de 2 · meta 1 × 8–12 · descanso 1:30')).toBeTruthy();
    expect(screen.getByText('Último exercício')).toBeTruthy();

    await fireEvent.press(screen.getByText('Finalizar'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/session/[id]/summary',
      params: { id: 's1' },
    });
  });

  it('changes a set type from its menu', async () => {
    await render(<LiveSessionScreen id="s1" />);

    await fireEvent(screen.getByLabelText('Série 2'), 'longPress');
    await fireEvent.press(screen.getByText('Drop set'));

    expect(sessionRepository.updateSet).toHaveBeenCalledWith('set3', { type: 'drop' });
  });

  it('removes a set from the menu opened by its number', async () => {
    await render(<LiveSessionScreen id="s1" />);

    await fireEvent.press(screen.getByLabelText('Série 1'));
    await fireEvent.press(screen.getByText('Remover série'));

    expect(sessionRepository.removeSet).toHaveBeenCalledWith('set2');
  });
});
