import { bestEstimatedOneRepMax, estimatedOneRepMax, totalVolume } from './metrics';

describe('totalVolume', () => {
  it('soma peso × repetições das séries de trabalho', () => {
    expect(
      totalVolume([
        { weightKg: 100, reps: 5 },
        { weightKg: 80, reps: 10 },
      ]),
    ).toBe(1300);
  });

  it('ignora aquecimento e séries sem repetições', () => {
    expect(
      totalVolume([
        { weightKg: 40, reps: 10, isWarmup: true },
        { weightKg: 100, reps: 0 },
        { weightKg: 60, reps: 8 },
      ]),
    ).toBe(480);
  });

  it('retorna 0 sem séries', () => {
    expect(totalVolume([])).toBe(0);
  });
});

describe('estimatedOneRepMax', () => {
  it('usa a fórmula de Epley', () => {
    expect(estimatedOneRepMax({ weightKg: 100, reps: 10 })).toBeCloseTo(133.33, 2);
  });

  it('com 1 repetição retorna o próprio peso', () => {
    expect(estimatedOneRepMax({ weightKg: 120, reps: 1 })).toBe(120);
  });

  it('retorna 0 para aquecimento', () => {
    expect(estimatedOneRepMax({ weightKg: 100, reps: 5, isWarmup: true })).toBe(0);
  });
});

describe('bestEstimatedOneRepMax', () => {
  it('escolhe a série com maior 1RM estimado', () => {
    expect(
      bestEstimatedOneRepMax([
        { weightKg: 100, reps: 5 },
        { weightKg: 90, reps: 10 },
      ]),
    ).toBeCloseTo(120, 5);
  });
});
