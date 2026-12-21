import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { RoutineSummary } from '../data/routine-repository';
import { RoutinesScreen } from './routines-screen';
import { routineRepository, useRoutines } from './use-routines';

jest.mock('./use-routines', () => ({
  useRoutines: jest.fn(),
  routineRepository: { create: jest.fn() },
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
}));

function routine(overrides: Partial<RoutineSummary>): RoutineSummary {
  return {
    id: 'a',
    name: 'Treino A',
    position: 0,
    color: null,
    isArchived: false,
    exerciseCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  };
}

const mockUseRoutines = jest.mocked(useRoutines);

describe('RoutinesScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists routines with their exercise count and archived total', async () => {
    mockUseRoutines.mockReturnValue({
      routines: [
        routine({ id: 'a', name: 'Treino A', exerciseCount: 6 }),
        routine({ id: 'b', name: 'Treino B', exerciseCount: 1 }),
      ],
      archivedCount: 2,
    });

    await render(<RoutinesScreen />);

    expect(screen.getByText('6 exercícios')).toBeTruthy();
    expect(screen.getByText('1 exercício')).toBeTruthy();
    expect(screen.getByText('2 fichas arquivadas')).toBeTruthy();
  });

  it('creates a routine and opens the editor', async () => {
    mockUseRoutines.mockReturnValue({ routines: [], archivedCount: 0 });
    jest.mocked(routineRepository.create).mockReturnValue(routine({ id: 'new' }));

    await render(<RoutinesScreen />);
    await fireEvent.press(screen.getByText('Criar ficha'));

    expect(routineRepository.create).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/routines/[id]',
      params: { id: 'new' },
    });
  });
});
