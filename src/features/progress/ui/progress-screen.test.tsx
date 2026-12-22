import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { rangeBuckets } from '../domain/progress';
import { ProgressScreen } from './progress-screen';
import { useProgress } from './use-progress';

jest.mock('./use-progress', () => ({ useProgress: jest.fn() }));
jest.mock('@/features/workouts/ui/use-sessions', () => ({
  useNow: () => new Date(2026, 11, 17, 15),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const today = new Date(2026, 11, 17, 15);

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('ProgressScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useProgress).mockImplementation((range) => ({
      buckets: rangeBuckets(range, today, 1),
      volumes: rangeBuckets(range, today, 1).map((_, i) => (i + 1) * 1000 + 450),
      workoutsPerWeek: 3.6,
      volumeChange: 0.22,
      muscleGroups: [
        { label: 'Pernas', sets: 18 },
        { label: 'Costas', sets: 16 },
      ],
      exercises: [
        {
          exerciseId: 'bench',
          name: 'Supino reto com barra',
          sessions: 24,
          estimatedOneRepMax: 82.7,
        },
      ],
    }));
  });

  it('shows the Figma metrics, chart and muscle groups', async () => {
    await render(<ProgressScreen />);

    expect(screen.getByText('3,6')).toBeTruthy();
    expect(screen.getByText('+22%')).toBeTruthy();
    expect(screen.getByText('Volume em 8 semanas')).toBeTruthy();
    expect(screen.getByText('8.450 kg')).toBeTruthy();
    expect(screen.getByText('14/12')).toBeTruthy();
    expect(screen.getByText('Pernas')).toBeTruthy();
    expect(screen.getByText('18')).toBeTruthy();
  });

  it('switches the range', async () => {
    await render(<ProgressScreen />);

    await fireEvent.press(screen.getByText('1 ano'));

    expect(useProgress).toHaveBeenLastCalledWith('1y', expect.any(Date));
    expect(screen.getByText('Volume mensal')).toBeTruthy();
    expect(screen.getByText('Volume em 1 ano')).toBeTruthy();
  });

  it('opens an exercise', async () => {
    await render(<ProgressScreen />);

    await fireEvent.press(screen.getByText('Supino reto com barra'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/progress/[exerciseId]',
      params: { exerciseId: 'bench' },
    });
  });
});
