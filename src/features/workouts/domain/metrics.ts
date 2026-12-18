/** Uma série registrada numa sessão de treino. */
export interface SetEntry {
  weightKg: number;
  reps: number;
  /** Séries de aquecimento não contam para volume nem recordes. */
  isWarmup?: boolean;
}

function isValidWorkSet(set: SetEntry): boolean {
  return !set.isWarmup && set.reps > 0 && set.weightKg >= 0;
}

/** Volume total (kg × reps) das séries válidas. */
export function totalVolume(sets: readonly SetEntry[]): number {
  return sets.filter(isValidWorkSet).reduce((sum, set) => sum + set.weightKg * set.reps, 0);
}

/**
 * 1RM estimado pela fórmula de Epley: peso × (1 + reps / 30).
 * Com 1 repetição, o 1RM é o próprio peso.
 */
export function estimatedOneRepMax(set: SetEntry): number {
  if (!isValidWorkSet(set)) return 0;
  if (set.reps === 1) return set.weightKg;
  return set.weightKg * (1 + set.reps / 30);
}

/** Melhor 1RM estimado entre as séries, ou 0 se não houver série válida. */
export function bestEstimatedOneRepMax(sets: readonly SetEntry[]): number {
  return sets.reduce((best, set) => Math.max(best, estimatedOneRepMax(set)), 0);
}
