import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { sessionRepository } from '@/features/workouts/ui/use-sessions';

import { HistoryScreen } from './history-screen';

jest.mock('@/features/workouts/ui/use-sessions', () => ({
  useNow: () => new Date(2026, 11, 17, 15),
  sessionRepository: { finishedBetween: jest.fn() },
}));
jest.mock('@/features/home/use-home', () => ({ WEEK_STARTS_ON: 1 }));
jest.mock('@/db/use-database-version', () => ({ useDatabaseVersion: () => 0 }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const december = [
  {
    id: 'a',
    name: 'Treino A',
    startedAt: new Date(2026, 11, 15, 18),
    endedAt: new Date(2026, 11, 15, 18, 58),
    volumeKg: 9640,
  },
  {
    id: 'c',
    name: 'Treino C',
    startedAt: new Date(2026, 11, 16, 7),
    endedAt: new Date(2026, 11, 16, 8, 4),
    volumeKg: 14200,
  },
];

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('HistoryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(sessionRepository.finishedBetween)
      .mockImplementation((from) => (from.getMonth() === 11 ? [...december] : []));
  });

  it('shows the month, the count and the latest workouts first', async () => {
    await render(<HistoryScreen />);

    expect(screen.getByText('Dezembro 2026')).toBeTruthy();
    expect(screen.getByText('2 treinos em dezembro')).toBeTruthy();
    expect(screen.getByLabelText('Ter, 15 dez, treinou')).toBeTruthy();
    const names = screen.getAllByText(/^Treino [AC]$/).map((node) => node.props.children);
    expect(names).toEqual(['Treino C', 'Treino A']);
    expect(screen.getByText('Qua, 16 dez · 1 h 04')).toBeTruthy();
    expect(screen.getByText('14.200 kg')).toBeTruthy();
  });

  it('filters by the tapped day and opens a workout', async () => {
    await render(<HistoryScreen />);

    await fireEvent.press(screen.getByLabelText('Ter, 15 dez, treinou'));
    expect(screen.queryByText('Treino C')).toBeNull();

    await fireEvent.press(screen.getByText('Treino A'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/history/[id]', params: { id: 'a' } });
  });

  it('goes back a month', async () => {
    await render(<HistoryScreen />);

    await fireEvent.press(screen.getByLabelText('Mês anterior'));

    expect(screen.getByText('Novembro 2026')).toBeTruthy();
    expect(screen.getByText('Nenhum treino neste mês.')).toBeTruthy();
  });
});
