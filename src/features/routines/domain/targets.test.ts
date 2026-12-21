import {
  formatReps,
  formatRest,
  formatTargets,
  nextRoutineName,
  normalizeTargets,
} from './targets';

describe('formatRest', () => {
  it('formats seconds as m:ss', () => {
    expect(formatRest(90)).toBe('1:30');
    expect(formatRest(60)).toBe('1:00');
    expect(formatRest(45)).toBe('0:45');
  });
});

describe('formatReps', () => {
  it('shows a range, a single value or "até a falha"', () => {
    expect(formatReps(8, 12)).toBe('8–12');
    expect(formatReps(10, 10)).toBe('10');
    expect(formatReps(null, 15)).toBe('15');
    expect(formatReps(null, null)).toBe('até a falha');
  });
});

describe('formatTargets', () => {
  it('matches the Figma summary', () => {
    expect(formatTargets({ targetSets: 4, repsMin: 8, repsMax: 12, restSeconds: 90 })).toBe(
      '4 × 8–12 · descanso 1:30',
    );
    expect(formatTargets({ targetSets: 2, repsMin: null, repsMax: null, restSeconds: null })).toBe(
      '2 × até a falha',
    );
  });
});

describe('normalizeTargets', () => {
  it('swaps inverted ranges and clamps invalid values', () => {
    expect(normalizeTargets({ targetSets: 0, repsMin: 12, repsMax: 8, restSeconds: -5 })).toEqual({
      targetSets: 1,
      repsMin: 8,
      repsMax: 12,
      restSeconds: 0,
    });
  });

  it('treats NaN as empty', () => {
    expect(
      normalizeTargets({ targetSets: 3, repsMin: NaN, repsMax: 10, restSeconds: NaN }),
    ).toEqual({ targetSets: 3, repsMin: null, repsMax: 10, restSeconds: null });
  });
});

describe('nextRoutineName', () => {
  it('picks the next free letter', () => {
    expect(nextRoutineName([])).toBe('Treino A');
    expect(nextRoutineName(['Treino A', 'treino b'])).toBe('Treino C');
    expect(nextRoutineName(['Treino B'])).toBe('Treino A');
  });
});
