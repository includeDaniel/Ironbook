import { and, asc, count, eq, isNull, max, sql } from 'drizzle-orm';

import {
  exercises,
  routineExercises,
  routines,
  type Exercise,
  type Routine,
  type RoutineExercise,
} from '@/db/schema';
import type { Database } from '@/db/types';

import {
  DEFAULT_TARGETS,
  nextRoutineName,
  normalizeTargets,
  type Targets,
} from '../domain/targets';

export interface RoutineSummary extends Routine {
  exerciseCount: number;
}

export interface RoutineExerciseWithExercise extends RoutineExercise {
  exercise: Exercise;
}

export interface RoutineWithExercises extends Routine {
  exercises: RoutineExerciseWithExercise[];
}

const activeRoutine = isNull(routines.deletedAt);
const activeItem = isNull(routineExercises.deletedAt);

export function createRoutineRepository(db: Database) {
  function itemsOf(routineId: string): RoutineExerciseWithExercise[] {
    return db
      .select({ item: routineExercises, exercise: exercises })
      .from(routineExercises)
      .innerJoin(exercises, eq(exercises.id, routineExercises.exerciseId))
      .where(and(eq(routineExercises.routineId, routineId), activeItem))
      .orderBy(asc(routineExercises.position))
      .all()
      .map(({ item, exercise }) => ({ ...item, exercise }));
  }

  /** Rewrites positions as 0..n-1 in the given order. */
  function writeOrder(ids: readonly string[]) {
    ids.forEach((id, position) => {
      db.update(routineExercises).set({ position }).where(eq(routineExercises.id, id)).run();
    });
  }

  const repository = {
    /** Routines in display order, with how many exercises each has. */
    list({ archived = false }: { archived?: boolean } = {}): RoutineSummary[] {
      const exerciseCount = db
        .select({ routineId: routineExercises.routineId, value: count().as('value') })
        .from(routineExercises)
        .where(activeItem)
        .groupBy(routineExercises.routineId)
        .as('exercise_count');

      return db
        .select({
          routine: routines,
          exerciseCount: sql<number>`coalesce(${exerciseCount.value}, 0)`,
        })
        .from(routines)
        .leftJoin(exerciseCount, eq(exerciseCount.routineId, routines.id))
        .where(and(activeRoutine, eq(routines.isArchived, archived)))
        .orderBy(asc(routines.position), asc(routines.createdAt))
        .all()
        .map(({ routine, exerciseCount }) => ({ ...routine, exerciseCount }));
    },

    countArchived(): number {
      return (
        db
          .select({ value: count() })
          .from(routines)
          .where(and(activeRoutine, eq(routines.isArchived, true)))
          .get()?.value ?? 0
      );
    },

    get(id: string): RoutineWithExercises | undefined {
      const routine = db
        .select()
        .from(routines)
        .where(and(eq(routines.id, id), activeRoutine))
        .get();
      return routine ? { ...routine, exercises: itemsOf(id) } : undefined;
    },

    /** Creates a routine named "Treino A", "Treino B"… at the end of the list. */
    create(name?: string): Routine {
      const existing = db
        .select({ name: routines.name })
        .from(routines)
        .where(activeRoutine)
        .all()
        .map((row) => row.name);
      const last = db
        .select({ value: max(routines.position) })
        .from(routines)
        .where(activeRoutine)
        .get();
      return db
        .insert(routines)
        .values({
          name: name?.trim() || nextRoutineName(existing),
          position: (last?.value ?? -1) + 1,
        })
        .returning()
        .get();
    },

    rename(id: string, name: string): void {
      const trimmed = name.trim();
      if (!trimmed) return;
      db.update(routines).set({ name: trimmed }).where(eq(routines.id, id)).run();
    },

    setArchived(id: string, isArchived: boolean): void {
      db.update(routines).set({ isArchived }).where(eq(routines.id, id)).run();
    },

    /** Soft delete; past sessions keep their link to the routine. */
    remove(id: string): void {
      db.update(routines).set({ deletedAt: new Date() }).where(eq(routines.id, id)).run();
    },

    /** Copies a routine and its exercises as "<name> (cópia)". */
    duplicate(id: string): Routine | undefined {
      return db.transaction(() => {
        const source = repository.get(id);
        if (!source) return undefined;
        const copy = repository.create(`${source.name} (cópia)`);
        for (const item of source.exercises) {
          db.insert(routineExercises)
            .values({
              routineId: copy.id,
              exerciseId: item.exerciseId,
              position: item.position,
              warmupSets: item.warmupSets,
              prepSets: item.prepSets,
              targetSets: item.targetSets,
              repsMin: item.repsMin,
              repsMax: item.repsMax,
              restSeconds: item.restSeconds,
              note: item.note,
            })
            .run();
        }
        return copy;
      });
    },

    /** Appends an exercise with default targets. */
    addExercise(routineId: string, exerciseId: string): RoutineExercise {
      const last = db
        .select({ value: max(routineExercises.position) })
        .from(routineExercises)
        .where(and(eq(routineExercises.routineId, routineId), activeItem))
        .get();
      return db
        .insert(routineExercises)
        .values({
          routineId,
          exerciseId,
          position: (last?.value ?? -1) + 1,
          ...DEFAULT_TARGETS,
        })
        .returning()
        .get();
    },

    updateTargets(itemId: string, targets: Targets): void {
      db.update(routineExercises)
        .set(normalizeTargets(targets))
        .where(eq(routineExercises.id, itemId))
        .run();
    },

    removeExercise(itemId: string): void {
      db.transaction(() => {
        const item = db
          .select()
          .from(routineExercises)
          .where(eq(routineExercises.id, itemId))
          .get();
        if (!item) return;
        db.update(routineExercises)
          .set({ deletedAt: new Date() })
          .where(eq(routineExercises.id, itemId))
          .run();
        writeOrder(itemsOf(item.routineId).map((i) => i.id));
      });
    },

    /** Moves an exercise one step up (-1) or down (+1). */
    moveExercise(itemId: string, direction: -1 | 1): void {
      db.transaction(() => {
        const item = db
          .select()
          .from(routineExercises)
          .where(eq(routineExercises.id, itemId))
          .get();
        if (!item) return;
        const ids = itemsOf(item.routineId).map((i) => i.id);
        const from = ids.indexOf(itemId);
        const to = from + direction;
        if (from < 0 || to < 0 || to >= ids.length) return;
        [ids[from], ids[to]] = [ids[to], ids[from]];
        writeOrder(ids);
      });
    },
  };

  return repository;
}

export type RoutineRepository = ReturnType<typeof createRoutineRepository>;
