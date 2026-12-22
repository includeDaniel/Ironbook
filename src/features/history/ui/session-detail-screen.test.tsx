import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import type { SessionDetail } from '@/features/workouts/data/session-repository';
import { sessionRepository, useSession } from '@/features/workouts/ui/use-sessions';

import { SessionDetailScreen } from './session-detail-screen';

jest.mock('@/features/workouts/ui/use-sessions', () => ({
  useSession: jest.fn(),
  sessionRepository: { remove: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const set = (id: string, type: 'warmup' | 'normal', weightKg: number, reps: number) => ({
  id,
  type,
  weightKg,
  reps,
  durationSeconds: null,
  isCompleted: true,
});

const session = {
  id: 's1',
  name: 'Treino teste',
  startedAt: new Date(2026, 11, 21, 16, 0),
  endedAt: new Date(2026, 11, 21, 16, 40),
  note: 'Só testando',
  exercises: [
    {
      id: 'se1',
      exercise: { name: 'Supino reto', measurementType: 'weight_reps' },
      sets: [set('1', 'warmup', 20, 15), set('2', 'normal', 60, 10)],
    },
  ],
} as unknown as SessionDetail;

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('SessionDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useSession).mockReturnValue(session);
  });

  it('shows what was done', async () => {
    await render(<SessionDetailScreen id="s1" />);

    expect(screen.getByText('Treino teste')).toBeTruthy();
    expect(screen.getByText('Seg, 21 dez · 40 min')).toBeTruthy();
    expect(screen.getByText('600 kg')).toBeTruthy();
    expect(screen.getByText('20 × 15')).toBeTruthy();
    expect(screen.getByText('Só testando')).toBeTruthy();
  });

  it('deletes the workout after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    await render(<SessionDetailScreen id="s1" />);

    await fireEvent.press(screen.getByText('Excluir treino'));
    const buttons = alert.mock.calls[0][2]!;
    buttons.find((button) => button.text === 'Excluir')!.onPress!();

    expect(sessionRepository.remove).toHaveBeenCalledWith('s1');
    expect(router.back).toHaveBeenCalled();
  });
});
