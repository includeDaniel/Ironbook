import {
  exerciseOverview,
  exerciseSessions,
  previousPeriod,
  rangeBuckets,
  setsByMuscleGroup,
  volumeByBucket,
  workoutsPerWeek,
  type SetRow,
} from './progress';

const row = (overrides: Partial<SetRow>): SetRow => ({
  sessionId: 's1',
  startedAt: new Date(2026, 11, 15, 18),
  exerciseId: 'bench',
  exerciseName: 'Supino',
  primaryMuscle: 'chest',
  type: 'normal',
  weightKg: 60,
  reps: 10,
  ...overrides,
});

const thursday = new Date(2026, 11, 17, 15);

describe('rangeBuckets', () => {
  it('builds 8 weekly buckets ending with the current week', () => {
    const buckets = rangeBuckets('8w', thursday, 1);
    expect(buckets).toHaveLength(8);
    expect(buckets[7]).toMatchObject({
      start: new Date(2026, 11, 14),
      end: new Date(2026, 11, 21),
      label: '14/12',
    });
    expect(buckets[0].label).toBe('26/10');
  });

  it('builds 13 weeks for 3 months and 12 months for a year', () => {
    expect(rangeBuckets('3m', thursday, 1)).toHaveLength(13);
    const year = rangeBuckets('1y', thursday, 1);
    expect(year.map((b) => b.label)).toEqual([
      'jan',
      'fev',
      'mar',
      'abr',
      'mai',
      'jun',
      'jul',
      'ago',
      'set',
      'out',
      'nov',
      'dez',
    ]);
    expect(year[11].end).toEqual(new Date(2027, 0, 1));
  });

  it('gives the period before, of the same length', () => {
    const buckets = rangeBuckets('8w', thursday, 1);
    const before = previousPeriod(buckets);
    expect(before.end).toEqual(buckets[0].start);
    expect(buckets[0].start.getTime() - before.start.getTime()).toBeCloseTo(56 * 86_400_000, -6);
  });
});

describe('volume and frequency', () => {
  const buckets = rangeBuckets('8w', thursday, 1);
  const rows = [
    row({ sessionId: 's1', startedAt: new Date(2026, 11, 15, 18) }),
    row({ sessionId: 's1', type: 'warmup', weightKg: 20, reps: 15 }),
    row({ sessionId: 's2', startedAt: new Date(2026, 11, 8, 18), weightKg: 50 }),
  ];

  it('sums working-set volume per bucket', () => {
    const volumes = volumeByBucket(rows, buckets);
    expect(volumes[7]).toBe(600);
    expect(volumes[6]).toBe(500);
    expect(volumes[0]).toBe(0);
  });

  it('averages workouts per week', () => {
    expect(workoutsPerWeek(rows, buckets)).toBeCloseTo(2 / 8);
  });
});

describe('setsByMuscleGroup', () => {
  it('counts working sets by group, most trained first', () => {
    expect(
      setsByMuscleGroup([
        row({ primaryMuscle: 'quadriceps' }),
        row({ primaryMuscle: 'hamstrings' }),
        row({ primaryMuscle: 'chest' }),
        row({ primaryMuscle: 'chest', type: 'warmup' }),
        row({ primaryMuscle: 'biceps' }),
      ]),
    ).toEqual([
      { label: 'Pernas', sets: 2 },
      { label: 'Peito', sets: 1 },
      { label: 'Braços', sets: 1 },
    ]);
  });
});

describe('exerciseSessions', () => {
  it('summarizes each session: best set, 1RM, max weight and working sets', () => {
    const sessions = exerciseSessions([
      row({ sessionId: 'b', startedAt: new Date(2026, 11, 17), weightKg: 62.5, reps: 10 }),
      row({ sessionId: 'b', startedAt: new Date(2026, 11, 17), weightKg: 65, reps: 6 }),
      row({
        sessionId: 'b',
        startedAt: new Date(2026, 11, 17),
        type: 'warmup',
        weightKg: 100,
        reps: 1,
      }),
      row({ sessionId: 'a', startedAt: new Date(2026, 11, 15), weightKg: 60, reps: 10 }),
    ]);
    expect(sessions.map((s) => s.sessionId)).toEqual(['a', 'b']);
    expect(sessions[1]).toMatchObject({
      bestSet: { weightKg: 62.5, reps: 10 },
      maxWeight: 65,
      workingSets: 2,
    });
    expect(sessions[1].estimatedOneRepMax).toBeCloseTo(83.33, 2);
  });
});

describe('exerciseOverview', () => {
  it('lists exercises by how often they were done', () => {
    expect(
      exerciseOverview([
        row({
          sessionId: 'a',
          exerciseId: 'squat',
          exerciseName: 'Agachamento',
          weightKg: 100,
          reps: 5,
        }),
        row({ sessionId: 'a' }),
        row({ sessionId: 'b', weightKg: 62.5 }),
      ]),
    ).toEqual([
      { exerciseId: 'bench', name: 'Supino', sessions: 2, estimatedOneRepMax: 62.5 * (4 / 3) },
      expect.objectContaining({ exerciseId: 'squat', sessions: 1 }),
    ]);
  });
});
