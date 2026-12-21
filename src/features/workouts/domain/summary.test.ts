import { exerciseBests, findRecords, sessionTotals, volumeChange } from './summary';

const done = (weightKg: number, reps: number, type: 'normal' | 'warmup' = 'normal') => ({
  type,
  weightKg,
  reps,
  isCompleted: true,
});

describe('sessionTotals', () => {
  it('counts only completed working sets in the volume', () => {
    expect(
      sessionTotals([
        done(20, 15, 'warmup'),
        done(60, 10),
        done(60, 8),
        { type: 'normal', weightKg: 60, reps: 8, isCompleted: false },
      ]),
    ).toEqual({ volumeKg: 1080, setsDone: 3, setsTotal: 4 });
  });
});

describe('volumeChange', () => {
  it('returns the fraction, or null without a previous session', () => {
    expect(volumeChange(1060, 1000)).toBeCloseTo(0.06);
    expect(volumeChange(1000, null)).toBeNull();
    expect(volumeChange(1000, 0)).toBeNull();
  });
});

describe('exerciseBests', () => {
  it('ignores warm-ups and unfinished sets', () => {
    expect(
      exerciseBests([
        done(100, 5, 'warmup'),
        done(60, 10),
        { type: 'normal', weightKg: 200, reps: 1, isCompleted: false },
      ]),
    ).toEqual({ estimatedOneRepMax: 80, maxWeight: 60 });
  });
});

describe('findRecords', () => {
  const previous = new Map([
    ['bench', { estimatedOneRepMax: 80, maxWeight: 60 }],
    ['fly', { estimatedOneRepMax: 30, maxWeight: 20 }],
    ['row', { estimatedOneRepMax: 90, maxWeight: 70 }],
  ]);

  it('reports a better estimated 1RM first, then a heavier weight', () => {
    expect(
      findRecords(
        [
          { exerciseId: 'bench', name: 'Supino', sets: [done(62.5, 10)] },
          { exerciseId: 'fly', name: 'Crucifixo', sets: [done(22.5, 2)] },
          { exerciseId: 'row', name: 'Remada', sets: [done(60, 10)] },
          { exerciseId: 'new', name: 'Novo', sets: [done(100, 10)] },
        ],
        previous,
      ),
    ).toEqual([
      expect.objectContaining({
        exerciseId: 'bench',
        type: 'estimated_1rm',
        value: 62.5 * (4 / 3),
      }),
      expect.objectContaining({ exerciseId: 'fly', type: 'max_weight', value: 22.5, delta: 2.5 }),
    ]);
  });
});
