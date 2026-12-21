import { eq } from 'drizzle-orm';

import {
  activities,
  exerciseSets,
  exercises,
  routineExercises,
  routines,
  sessionExercises,
  settings,
  strengthSessions,
} from './schema';
import { createTestDatabase } from './testing';

describe('database schema', () => {
  it('stores a full strength session and loads it through relations', () => {
    const db = createTestDatabase();
    const exercise = db
      .insert(exercises)
      .values({ name: 'Supino reto', primaryMuscle: 'chest' })
      .returning()
      .get();
    const routine = db.insert(routines).values({ name: 'Treino A' }).returning().get();
    db.insert(routineExercises)
      .values({ routineId: routine.id, exerciseId: exercise.id, repsMin: 8, repsMax: 12 })
      .run();

    const activity = db
      .insert(activities)
      .values({ type: 'strength', startedAt: new Date('2026-12-18T10:00:00Z') })
      .returning()
      .get();
    const session = db
      .insert(strengthSessions)
      .values({ activityId: activity.id, routineId: routine.id })
      .returning()
      .get();
    const sessionExercise = db
      .insert(sessionExercises)
      .values({ sessionId: session.id, exerciseId: exercise.id })
      .returning()
      .get();
    db.insert(exerciseSets)
      .values([
        {
          sessionExerciseId: sessionExercise.id,
          setNumber: 1,
          weightKg: 40,
          reps: 10,
          type: 'warmup',
        },
        {
          sessionExerciseId: sessionExercise.id,
          setNumber: 2,
          weightKg: 80,
          reps: 8,
          isCompleted: true,
        },
      ])
      .run();

    const loaded = db.query.strengthSessions
      .findFirst({
        where: eq(strengthSessions.id, session.id),
        with: {
          activity: true,
          routine: true,
          exercises: { with: { exercise: true, sets: true } },
        },
      })
      .sync();

    expect(loaded?.activity.type).toBe('strength');
    expect(loaded?.routine?.name).toBe('Treino A');
    expect(loaded?.exercises[0].exercise.name).toBe('Supino reto');
    expect(loaded?.exercises[0].sets.map((s) => s.weightKg)).toEqual([40, 80]);
  });

  it('deletes the session tree when its activity is deleted', () => {
    const db = createTestDatabase();
    const exercise = db
      .insert(exercises)
      .values({ name: 'Remada', primaryMuscle: 'back' })
      .returning()
      .get();
    const activity = db
      .insert(activities)
      .values({ type: 'strength', startedAt: new Date() })
      .returning()
      .get();
    const session = db
      .insert(strengthSessions)
      .values({ activityId: activity.id })
      .returning()
      .get();
    const sessionExercise = db
      .insert(sessionExercises)
      .values({ sessionId: session.id, exerciseId: exercise.id })
      .returning()
      .get();
    db.insert(exerciseSets)
      .values({ sessionExerciseId: sessionExercise.id, setNumber: 1, weightKg: 50, reps: 10 })
      .run();

    db.delete(activities).where(eq(activities.id, activity.id)).run();

    expect(db.select().from(strengthSessions).all()).toHaveLength(0);
    expect(db.select().from(exerciseSets).all()).toHaveLength(0);
  });

  it('uses sensible defaults for settings', () => {
    const db = createTestDatabase();
    const row = db.insert(settings).values({}).returning().get();

    expect(row).toMatchObject({ id: 1, weightUnit: 'kg', defaultRestSeconds: 90, weekStartsOn: 1 });
  });
});
