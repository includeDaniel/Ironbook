import { sql } from 'drizzle-orm';

import { createTestDatabase } from '@/db/testing';
import { createExerciseRepository } from '@/features/exercises/data/exercise-repository';
import { bundledExerciseId, seedExerciseLibrary } from '@/features/exercises/data/seed';
import { createRoutineRepository } from '@/features/routines/data/routine-repository';
import { createSessionRepository } from '@/features/workouts/data/session-repository';

import { createFakeRemote } from '../data/fake-remote';
import { createLocalSyncStore } from '../data/local-store';
import { runSync } from './sync';
import { SYNC_TABLES } from './tables';

const USER = 'user-1';
const BENCH = bundledExerciseId('Barbell_Bench_Press_-_Medium_Grip');

function device() {
  const db = createTestDatabase();
  seedExerciseLibrary(db);
  return {
    db,
    store: createLocalSyncStore(db),
    exercises: createExerciseRepository(db),
    routines: createRoutineRepository(db),
    sessions: createSessionRepository(db),
  };
}

function logWorkout(phone: ReturnType<typeof device>, start: string, end: string) {
  const id = phone.sessions.start(undefined, new Date(start));
  phone.sessions.addExercise(id, BENCH);
  const [set] = phone.sessions.get(id)!.exercises[0].sets;
  phone.sessions.updateSet(set.id, { weightKg: 60, reps: 10, isCompleted: true });
  phone.sessions.finish(id, undefined, new Date(end));
  return id;
}

describe('runSync', () => {
  it('restores routines, custom exercises and workouts on another device', async () => {
    const remote = createFakeRemote();
    const phone = device();
    const custom = phone.exercises.createCustom({
      name: 'Remada na máquina X',
      primaryMuscle: 'lats',
      equipment: 'machine',
      measurementType: 'weight_reps',
      instructions: [],
    });
    const routine = phone.routines.create('Treino A');
    phone.routines.addExercise(routine.id, BENCH);
    phone.routines.addExercise(routine.id, custom.id);
    const workout = logWorkout(phone, '2026-12-22T10:00:00Z', '2026-12-22T11:00:00Z');

    expect(await runSync(phone.store, remote, USER)).toMatchObject({ pushed: expect.any(Number) });
    // Bundled exercises are never uploaded.
    expect(remote.rows('exercise')).toHaveLength(1);

    const newPhone = device();
    await runSync(newPhone.store, remote, USER);

    expect(newPhone.routines.get(routine.id)?.exercises.map((item) => item.exerciseId)).toEqual([
      BENCH,
      custom.id,
    ]);
    const restored = newPhone.sessions.get(workout);
    expect(restored?.exercises[0].sets[0]).toMatchObject({ weightKg: 60, reps: 10 });
  });

  it('never uploads a workout in progress, then sends it whole once finished', async () => {
    const remote = createFakeRemote();
    const phone = device();
    await runSync(phone.store, remote, USER);

    const id = phone.sessions.start(undefined, new Date('2026-12-22T10:00:00Z'));
    phone.sessions.addExercise(id, BENCH);
    const [set] = phone.sessions.get(id)!.exercises[0].sets;
    phone.sessions.updateSet(set.id, { weightKg: 80, reps: 5, isCompleted: true });
    await runSync(phone.store, remote, USER);
    expect(remote.rows('activity')).toHaveLength(0);
    expect(remote.rows('exercise_set')).toHaveLength(0);

    phone.sessions.finish(id, undefined, new Date(Date.now() + 1000));
    await runSync(phone.store, remote, USER);
    expect(remote.rows('activity')).toHaveLength(1);
    expect(remote.rows('exercise_set')).toEqual([expect.objectContaining({ weight_kg: 80 })]);
  });

  it('keeps the newest change when both devices edit the same row', async () => {
    const remote = createFakeRemote();
    const phone = device();
    const routine = phone.routines.create('Treino A');
    await runSync(phone.store, remote, USER);
    const tablet = device();
    await runSync(tablet.store, remote, USER);

    phone.routines.rename(routine.id, 'Peito e tríceps');
    await new Promise((resolve) => setTimeout(resolve, 5));
    tablet.routines.rename(routine.id, 'Superiores');
    await runSync(tablet.store, remote, USER);
    await runSync(phone.store, remote, USER);

    expect(phone.routines.get(routine.id)?.name).toBe('Superiores');
  });

  it('carries deletions as soft deletes', async () => {
    const remote = createFakeRemote();
    const phone = device();
    const workout = logWorkout(phone, '2026-12-22T10:00:00Z', '2026-12-22T11:00:00Z');
    await runSync(phone.store, remote, USER);
    const tablet = device();
    await runSync(tablet.store, remote, USER);
    expect(tablet.sessions.get(workout)).toBeDefined();

    await new Promise((resolve) => setTimeout(resolve, 5));
    phone.sessions.remove(workout);
    await runSync(phone.store, remote, USER);
    await runSync(tablet.store, remote, USER);

    expect(tablet.sessions.get(workout)).toBeUndefined();
  });
});

describe('SYNC_TABLES', () => {
  const db = createTestDatabase();

  it.each(SYNC_TABLES.map((table) => [table.name, table] as const))(
    'matches the %s table and its foreign keys',
    (_, table) => {
      const columns = db
        .all<{ name: string }>(sql.raw(`PRAGMA table_info("${table.name}")`))
        .map((column) => column.name);
      expect([...table.columns].sort()).toEqual(columns.sort());

      const keys = db.all<{ from: string; table: string }>(
        sql.raw(`PRAGMA foreign_key_list("${table.name}")`),
      );
      expect(Object.fromEntries(keys.map((key) => [key.from, key.table]))).toEqual(
        Object.fromEntries(
          Object.entries(table.parents ?? {}).map(([column, parent]) => [column, parent.table]),
        ),
      );
    },
  );
});

describe('applying remote rows', () => {
  it('skips rows whose parent is missing instead of failing', async () => {
    const remote = createFakeRemote();
    const phone = device();
    const workout = logWorkout(phone, '2026-12-22T10:00:00Z', '2026-12-22T11:00:00Z');
    await runSync(phone.store, remote, USER);
    // A session item pointing at an exercise only a newer app version has.
    const [item] = remote.rows('session_exercise');
    await remote.push(
      SYNC_TABLES.find((table) => table.name === 'session_exercise')!,
      [{ ...item, id: 'future-item', exercise_id: 'fedb:From_The_Future', updated_at: Date.now() }],
    );

    const tablet = device();
    await expect(runSync(tablet.store, remote, USER)).resolves.toBeDefined();
    expect(tablet.sessions.get(workout)?.exercises).toHaveLength(1);
  });
});
