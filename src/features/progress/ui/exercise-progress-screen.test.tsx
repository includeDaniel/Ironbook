import { render, screen } from '@testing-library/react-native';

import type { Exercise } from '@/db/schema';
import { useExercise } from '@/features/exercises/ui/use-exercises';

import { ExerciseProgressScreen } from './exercise-progress-screen';
import { useExerciseProgress } from './use-progress';

jest.mock('./use-progress', () => ({ useExerciseProgress: jest.fn() }));
jest.mock('@/features/exercises/ui/use-exercises', () => ({ useExercise: jest.fn() }));
jest.mock('@/features/workouts/ui/use-sessions', () => ({
  useNow: () => new Date(2026, 11, 17, 15),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const session = (day: number, weightKg: number, reps: number) => ({
  sessionId: `s${day}`,
  date: new Date(2026, 11, day),
  estimatedOneRepMax: weightKg * (1 + reps / 30),
  maxWeight: weightKg,
  bestSet: { weightKg, reps },
  workingSets: 4,
});

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('ExerciseProgressScreen', () => {
  it('shows the bests, the change over 3 months and the last sessions', async () => {
    jest.mocked(useExercise).mockReturnValue({
      id: 'bench',
      name: 'Supino reto com barra',
      primaryMuscle: 'chest',
      equipment: 'barbell',
    } as Exercise);
    jest
      .mocked(useExerciseProgress)
      .mockReturnValue([session(11, 60, 9), session(15, 60, 10), session(17, 62.5, 10)]);

    await render(<ExerciseProgressScreen exerciseId="bench" />);

    expect(screen.getByText('Peito · Barra · 3 sessões')).toBeTruthy();
    expect(screen.getByText('83,3 kg')).toBeTruthy();
    expect(screen.getByText('62,5 kg')).toBeTruthy();
    expect(screen.getByText('+5,3 kg')).toBeTruthy();
    expect(screen.getByText('Qui, 17 dez')).toBeTruthy();
    expect(screen.getByText(/62,5 × 10/)).toBeTruthy();
  });
});
