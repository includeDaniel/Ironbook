import { bestEstimatedOneRepMax, estimatedOneRepMax, totalVolume } from './metrics';

describe('totalVolume', () => {
  it('sums weight × reps of work sets', () => {
    expect(
      totalVolume([
        { weightKg: 100, reps: 5 },
        { weightKg: 80, reps: 10 },
      ]),
    ).toBe(1300);
  });

  it('ignores warm-up sets and sets without reps', () => {
    expect(
      totalVolume([
        { weightKg: 40, reps: 10, isWarmup: true },
        { weightKg: 100, reps: 0 },
        { weightKg: 60, reps: 8 },
      ]),
    ).toBe(480);
  });

  it('returns 0 for no sets', () => {
    expect(totalVolume([])).toBe(0);
  });
});

describe('estimatedOneRepMax', () => {
  it('uses the Epley formula', () => {
    expect(estimatedOneRepMax({ weightKg: 100, reps: 10 })).toBeCloseTo(133.33, 2);
  });

  it('returns the weight itself for a single rep', () => {
    expect(estimatedOneRepMax({ weightKg: 120, reps: 1 })).toBe(120);
  });

  it('returns 0 for warm-up sets', () => {
    expect(estimatedOneRepMax({ weightKg: 100, reps: 5, isWarmup: true })).toBe(0);
  });
});

describe('bestEstimatedOneRepMax', () => {
  it('picks the set with the highest estimated 1RM', () => {
    expect(
      bestEstimatedOneRepMax([
        { weightKg: 100, reps: 5 },
        { weightKg: 90, reps: 10 },
      ]),
    ).toBeCloseTo(120, 5);
  });
});
