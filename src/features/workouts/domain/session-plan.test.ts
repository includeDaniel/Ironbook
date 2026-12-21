import { matchPrevious, planSets, setLabels } from './session-plan';

const previous = [
  { type: 'warmup' as const, weightKg: 20, reps: 15 },
  { type: 'normal' as const, weightKg: 60, reps: 10 },
  { type: 'normal' as const, weightKg: 60, reps: 9 },
  { type: 'failure' as const, weightKg: 60, reps: 7 },
];

describe('planSets', () => {
  it('lays out warm-up, preparation and working sets in order', () => {
    expect(planSets({ warmupSets: 1, prepSets: 1, targetSets: 2 }, []).map((s) => s.type)).toEqual([
      'warmup',
      'preparation',
      'normal',
      'normal',
    ]);
  });

  it('prefills each set from the previous session, by kind and order', () => {
    const filled = (weightKg: number | null, reps: number | null) => ({
      weightKg,
      reps,
      durationSeconds: null,
    });
    expect(planSets({ warmupSets: 2, prepSets: 1, targetSets: 4 }, previous)).toEqual([
      { type: 'warmup', ...filled(20, 15) },
      { type: 'warmup', ...filled(20, 15) },
      { type: 'preparation', ...filled(null, null) },
      { type: 'normal', ...filled(60, 10) },
      { type: 'normal', ...filled(60, 9) },
      { type: 'normal', ...filled(60, 7) },
      { type: 'normal', ...filled(60, 7) },
    ]);
  });
});

describe('matchPrevious', () => {
  it('pairs each set with the previous set of the same kind and order', () => {
    const sets = [
      { type: 'warmup' as const },
      { type: 'normal' as const },
      { type: 'drop' as const },
    ];
    expect(matchPrevious(sets, previous)).toEqual([previous[0], previous[1], previous[2]]);
  });
});

describe('setLabels', () => {
  it('letters warm-up and preparation sets and numbers working sets', () => {
    expect(setLabels(['warmup', 'warmup', 'preparation', 'normal', 'normal', 'drop'])).toEqual([
      'A',
      'A',
      'P',
      '1',
      '2',
      '3',
    ]);
  });
});
