import type { SetType } from '@/db/schema/activities';

import { estimatedOneRepMax, totalVolume } from './metrics';

export interface SummarySet {
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  isCompleted: boolean;
}

export interface SessionTotals {
  volumeKg: number;
  setsDone: number;
  setsTotal: number;
}

function workEntries(sets: readonly SummarySet[]) {
  return sets
    .filter((set) => set.isCompleted)
    .map((set) => ({ type: set.type, weightKg: set.weightKg ?? 0, reps: set.reps ?? 0 }));
}

/** Volume of completed working sets, and how many sets were done out of all planned. */
export function sessionTotals(sets: readonly SummarySet[]): SessionTotals {
  return {
    volumeKg: totalVolume(workEntries(sets)),
    setsDone: sets.filter((set) => set.isCompleted).length,
    setsTotal: sets.length,
  };
}

/** Change from the previous volume as a fraction (0.06 = +6%), or null without a comparison. */
export function volumeChange(current: number, previous: number | null | undefined): number | null {
  if (!previous || previous <= 0) return null;
  return (current - previous) / previous;
}

export interface ExerciseBests {
  estimatedOneRepMax: number;
  maxWeight: number;
}

/** Best estimated 1RM and heaviest weight among completed working sets. */
export function exerciseBests(sets: readonly SummarySet[]): ExerciseBests {
  let best = { estimatedOneRepMax: 0, maxWeight: 0 };
  for (const entry of workEntries(sets)) {
    const e1rm = estimatedOneRepMax(entry);
    if (e1rm === 0) continue;
    best = {
      estimatedOneRepMax: Math.max(best.estimatedOneRepMax, e1rm),
      maxWeight: Math.max(best.maxWeight, entry.weightKg),
    };
  }
  return best;
}

export interface SessionRecord {
  exerciseId: string;
  name: string;
  type: 'estimated_1rm' | 'max_weight';
  value: number;
  /** Improvement over the previous best. */
  delta: number;
}

/**
 * Records beaten in this session. An exercise done for the first time sets no
 * record (there is nothing to beat). A better estimated 1RM wins over a heavier
 * weight, so each exercise shows at most one record.
 */
export function findRecords(
  exercises: readonly { exerciseId: string; name: string; sets: readonly SummarySet[] }[],
  previousBests: ReadonlyMap<string, ExerciseBests>,
): SessionRecord[] {
  const records: SessionRecord[] = [];
  for (const { exerciseId, name, sets } of exercises) {
    const previous = previousBests.get(exerciseId);
    if (!previous || previous.estimatedOneRepMax === 0) continue;
    const current = exerciseBests(sets);
    const epsilon = 0.001;
    if (current.estimatedOneRepMax > previous.estimatedOneRepMax + epsilon) {
      records.push({
        exerciseId,
        name,
        type: 'estimated_1rm',
        value: current.estimatedOneRepMax,
        delta: current.estimatedOneRepMax - previous.estimatedOneRepMax,
      });
    } else if (current.maxWeight > previous.maxWeight + epsilon) {
      records.push({
        exerciseId,
        name,
        type: 'max_weight',
        value: current.maxWeight,
        delta: current.maxWeight - previous.maxWeight,
      });
    }
  }
  return records;
}
