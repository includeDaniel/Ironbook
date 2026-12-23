import { isNull } from 'drizzle-orm';

import { personalRecords } from '@/db/schema';
import { createTestDatabase } from '@/db/testing';
import { createExerciseRepository } from '@/features/exercises/data/exercise-repository';
import { createRoutineRepository } from '@/features/routines/data/routine-repository';

import { createSessionRepository, FREE_WORKOUT_NAME } from './session-repository';

const minutes = (n: number) => n * 60_000;

function setup() {
  const db = createTestDatabase();
  const exercises = createExerciseRepository(db);
  const routines = createRoutineRepository(db);
  const bench = exercises.create({ name: 'Supino reto', primaryMuscle: 'chest' });
  const fly = exercises.create({ name: 'Crucifixo', primaryMuscle: 'chest' });
  const routine = routines.create('Treino A');
  const benchItem = routines.addExercise(routine.id, bench.id);
  routines.updateTargets(benchItem.id, {
    warmupSets: 1,
    prepSets: 0,
    targetSets: 2,
    repsMin: 8,
    repsMax: 12,
    restSeconds: 120,
  });
  routines.addExercise(routine.id, fly.id);
  return { db, sessions: createSessionRepository(db), routine, bench, fly };
}

/** Fills and completes every set of an exercise with the same weight and reps. */
function doAll(
  sessions: ReturnType<typeof createSessionRepository>,
  sessionId: string,
  exerciseIndex: number,
  weightKg: number,
  reps: number,
) {
  const item = sessions.get(sessionId)!.exercises[exerciseIndex];
  for (const set of item.sets) sessions.updateSet(set.id, { weightKg, reps, isCompleted: true });
}

describe('session repository', () => {
  it('starts a session from a routine with its planned sets and targets', () => {
    const { sessions, routine } = setup();
    const start = new Date('2026-12-21T10:00:00Z');

    const id = sessions.start(routine.id, start);
    const session = sessions.get(id)!;

    expect(sessions.getActiveId()).toBe(id);
    expect(session).toMatchObject({ name: 'Treino A', startedAt: start, endedAt: null });
    expect(session.exercises.map((item) => item.exercise.name)).toEqual([
      'Supino reto',
      'Crucifixo',
    ]);
    expect(session.exercises[0]).toMatchObject({
      targetRepsMin: 8,
      targetRepsMax: 12,
      restSeconds: 120,
    });
    expect(session.exercises[0].sets.map((set) => [set.setNumber, set.type])).toEqual([
      [1, 'warmup'],
      [2, 'normal'],
      [3, 'normal'],
    ]);
    expect(session.exercises[1].sets).toHaveLength(3);
  });

  it('starts a free session with no exercises and adds them on demand', () => {
    const { sessions, bench } = setup();

    const id = sessions.start();
    sessions.addExercise(id, bench.id);

    const session = sessions.get(id)!;
    expect(session.name).toBe(FREE_WORKOUT_NAME);
    expect(session.exercises[0].sets).toHaveLength(3);
    expect(session.exercises[0].restSeconds).toBe(90);
  });

  it('prefills the next session with what was done last time', () => {
    const { sessions, routine } = setup();
    const first = sessions.start(routine.id, new Date('2026-12-20T10:00:00Z'));
    doAll(sessions, first, 0, 60, 10);
    sessions.finish(first, undefined, new Date('2026-12-20T11:00:00Z'));

    const second = sessions.start(routine.id, new Date('2026-12-21T10:00:00Z'));
    const bench = sessions.get(second)!.exercises[0];

    expect(bench.previous).toHaveLength(3);
    expect(bench.previous[0]).toEqual({
      type: 'warmup',
      weightKg: 60,
      reps: 10,
      durationSeconds: null,
    });
    expect(bench.sets.map((set) => [set.weightKg, set.reps])).toEqual([
      [60, 10],
      [60, 10],
      [60, 10],
    ]);
  });

  it('adds, edits and removes sets, keeping numbers contiguous', () => {
    const { sessions, routine } = setup();
    const id = sessions.start(routine.id);
    const item = sessions.get(id)!.exercises[0];
    sessions.updateSet(item.sets[2].id, { weightKg: 62.5, reps: 8 });

    const added = sessions.addSet(item.id);
    expect(added).toMatchObject({ setNumber: 4, type: 'normal', weightKg: 62.5, reps: 8 });

    sessions.removeSet(item.sets[1].id);
    expect(sessions.get(id)!.exercises[0].sets.map((set) => set.setNumber)).toEqual([1, 2, 3]);
  });

  it('summarizes duration, volume, sets and the change from last time', () => {
    const { sessions, routine } = setup();
    const t0 = new Date('2026-12-20T10:00:00Z');
    const first = sessions.start(routine.id, t0);
    doAll(sessions, first, 0, 50, 10);
    sessions.finish(first, undefined, new Date(t0.getTime() + minutes(50)));

    const t1 = new Date('2026-12-21T10:00:00Z');
    const second = sessions.start(routine.id, t1);
    doAll(sessions, second, 0, 55, 10);

    const summary = sessions.summarize(second, new Date(t1.getTime() + minutes(58)))!;
    expect(summary).toMatchObject({
      durationMs: minutes(58),
      volumeKg: 1100,
      setsDone: 3,
      setsTotal: 6,
      volumeChange: 0.1,
    });
    expect(summary.records).toEqual([
      expect.objectContaining({ name: 'Supino reto', type: 'estimated_1rm' }),
    ]);
  });

  it('finishes by dropping unfinished sets and storing records and the note', () => {
    const { db, sessions, routine } = setup();
    const first = sessions.start(routine.id, new Date('2026-12-20T10:00:00Z'));
    doAll(sessions, first, 0, 50, 10);
    sessions.finish(first, undefined, new Date('2026-12-20T11:00:00Z'));

    const second = sessions.start(routine.id, new Date('2026-12-21T10:00:00Z'));
    doAll(sessions, second, 0, 60, 10);
    const saved = sessions.finish(second, '  Bom treino  ', new Date('2026-12-21T11:00:00Z'));

    expect(saved).toBe(true);
    expect(sessions.getActiveId()).toBeUndefined();
    const session = sessions.get(second)!;
    expect(session.note).toBe('Bom treino');
    expect(session.exercises.map((item) => item.exercise.name)).toEqual(['Supino reto']);
    expect(db.select().from(personalRecords).all()).toEqual([
      expect.objectContaining({ type: 'estimated_1rm', value: 80 }),
    ]);
  });

  it('discards a session with nothing done instead of saving it', () => {
    const { sessions, routine } = setup();
    const id = sessions.start(routine.id);

    expect(sessions.finish(id)).toBe(false);
    expect(sessions.get(id)).toBeUndefined();
    expect(sessions.getActiveId()).toBeUndefined();
  });

  it('discards a session with everything in it', () => {
    const { sessions, routine } = setup();
    const id = sessions.start(routine.id);
    doAll(sessions, id, 0, 60, 10);

    sessions.discard(id);

    expect(sessions.get(id)).toBeUndefined();
  });

  it('lists finished sessions in a date range and remembers the last routine', () => {
    const { sessions, routine } = setup();
    expect(sessions.lastRoutineId()).toBeNull();
    const id = sessions.start(routine.id, new Date('2026-12-16T10:00:00Z'));
    doAll(sessions, id, 0, 60, 10);
    sessions.finish(id, undefined, new Date('2026-12-16T11:00:00Z'));
    sessions.start(routine.id, new Date('2026-12-17T10:00:00Z')); // in progress: left out

    const week = sessions.finishedBetween(
      new Date('2026-12-14T00:00:00Z'),
      new Date('2026-12-21T00:00:00Z'),
    );

    expect(week).toEqual([
      {
        id,
        name: 'Treino A',
        startedAt: new Date('2026-12-16T10:00:00Z'),
        endedAt: new Date('2026-12-16T11:00:00Z'),
        volumeKg: 1200,
      },
    ]);
    expect(sessions.lastRoutineId()).toBe(routine.id);
  });

  it('deletes a saved session from history, stats and records', () => {
    const { db, sessions, routine } = setup();
    const first = sessions.start(routine.id, new Date('2026-12-20T10:00:00Z'));
    doAll(sessions, first, 0, 50, 10);
    sessions.finish(first, undefined, new Date('2026-12-20T11:00:00Z'));
    const second = sessions.start(routine.id, new Date('2026-12-21T10:00:00Z'));
    doAll(sessions, second, 0, 60, 10);
    sessions.finish(second, undefined, new Date('2026-12-21T11:00:00Z'));
    expect(db.select().from(personalRecords).all()).toHaveLength(1);

    sessions.remove(second);

    expect(sessions.get(second)).toBeUndefined();
    expect(
      db.select().from(personalRecords).where(isNull(personalRecords.deletedAt)).all(),
    ).toHaveLength(0);
    expect(
      sessions.finishedBetween(new Date('2026-12-01T00:00:00Z'), new Date('2027-01-01T00:00:00Z')),
    ).toHaveLength(1);
    // The next session compares with the one that is left.
    const third = sessions.start(routine.id, new Date('2026-12-22T10:00:00Z'));
    expect(sessions.get(third)!.exercises[0].sets[1].weightKg).toBe(50);
  });
});
