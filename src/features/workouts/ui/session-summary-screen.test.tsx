import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { SessionDetail, SessionSummary } from '../data/session-repository';
import { SessionSummaryScreen } from './session-summary-screen';
import { sessionRepository, useSession } from './use-sessions';

jest.mock('./use-sessions', () => ({
  useSession: jest.fn(),
  sessionRepository: { summarize: jest.fn(), finish: jest.fn(), discard: jest.fn() },
}));
jest.mock('@/features/sync/ui/cloud-sync', () => ({ cloudSync: { sync: jest.fn() } }));
jest.mock('@/db/use-database-version', () => ({ useDatabaseVersion: () => 0 }));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), dismissAll: jest.fn() } }));

const session = {
  id: 's1',
  name: 'Treino A',
  startedAt: new Date(2026, 11, 17, 18, 0),
  note: null,
} as SessionDetail;

const summary: SessionSummary = {
  durationMs: 58 * 60_000,
  volumeKg: 9870,
  setsDone: 22,
  setsTotal: 24,
  volumeChange: 0.06,
  records: [
    {
      exerciseId: 'bench',
      name: 'Supino reto',
      type: 'estimated_1rm',
      value: 82.7,
      delta: 2.5,
    },
    { exerciseId: 'fly', name: 'Crucifixo na polia', type: 'max_weight', value: 22.5, delta: 2.5 },
  ],
};

jest.mock('@/features/settings/ui/use-settings', () => {
  const { createWeightFormat } = jest.requireActual('@/features/settings/domain/weight-unit');
  return {
    useSettings: () => ({ weightUnit: 'kg' }),
    useWeightFormat: () => createWeightFormat('kg'),
  };
});

describe('SessionSummaryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useSession).mockReturnValue(session);
    jest.mocked(sessionRepository.summarize).mockReturnValue(summary);
  });

  it('shows the totals and records as in Figma', async () => {
    await render(<SessionSummaryScreen id="s1" />);

    expect(screen.getByText('Quinta, 17 de dezembro')).toBeTruthy();
    expect(screen.getByText('Treino concluído')).toBeTruthy();
    expect(screen.getByText('58 min')).toBeTruthy();
    expect(screen.getByText('9.870 kg')).toBeTruthy();
    expect(screen.getByText('22 de 24')).toBeTruthy();
    expect(screen.getByText('+6%')).toBeTruthy();
    expect(screen.getByText('82,7 kg 1RM est.')).toBeTruthy();
    expect(screen.getByText('22,5 kg')).toBeTruthy();
  });

  it('saves the workout with the note and leaves', async () => {
    await render(<SessionSummaryScreen id="s1" />);

    await fireEvent.changeText(screen.getByLabelText('Nota'), 'Supino rendeu bem');
    await fireEvent.press(screen.getByText('Salvar treino'));

    expect(sessionRepository.finish).toHaveBeenCalledWith(
      's1',
      'Supino rendeu bem',
      expect.any(Date),
    );
    expect(router.dismissAll).toHaveBeenCalled();
  });

  it('only offers to go back or discard when no set was done', async () => {
    jest
      .mocked(sessionRepository.summarize)
      .mockReturnValue({ ...summary, setsDone: 0, records: [] });
    await render(<SessionSummaryScreen id="s1" />);

    expect(screen.getByText('Nenhuma série feita')).toBeTruthy();
    expect(screen.queryByText('Salvar treino')).toBeNull();
    await fireEvent.press(screen.getByText('Voltar ao treino'));
    expect(router.back).toHaveBeenCalled();
  });
});
