/** A set logged during a workout session. */
export interface SetEntry {
  weightKg: number;
  reps: number;
  /** Warm-up sets do not count towards volume or records. */
  isWarmup?: boolean;
}

function isValidWorkSet(set: SetEntry): boolean {
  return !set.isWarmup && set.reps > 0 && set.weightKg >= 0;
}

/** Total volume (kg × reps) of the valid work sets. */
export function totalVolume(sets: readonly SetEntry[]): number {
  return sets.filter(isValidWorkSet).reduce((sum, set) => sum + set.weightKg * set.reps, 0);
}

/**
 * Estimated 1RM using the Epley formula: weight × (1 + reps / 30).
 * For a single rep, the 1RM is the weight itself.
 */
export function estimatedOneRepMax(set: SetEntry): number {
  if (!isValidWorkSet(set)) return 0;
  if (set.reps === 1) return set.weightKg;
  return set.weightKg * (1 + set.reps / 30);
}

/** Best estimated 1RM across the sets, or 0 when there is no valid set. */
export function bestEstimatedOneRepMax(sets: readonly SetEntry[]): number {
  return sets.reduce((best, set) => Math.max(best, estimatedOneRepMax(set)), 0);
}
