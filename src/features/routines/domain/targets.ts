/** Default targets for an exercise added to a routine. */
export const DEFAULT_TARGETS = {
  warmupSets: 0,
  prepSets: 0,
  targetSets: 3,
  repsMin: 8,
  repsMax: 12,
  restSeconds: 90,
} as const;

export interface Targets {
  /** Warm-up sets (0 for none). */
  warmupSets: number;
  /** Preparation (feeder) sets (0 for none). */
  prepSets: number;
  /** Working sets. */
  targetSets: number;
  repsMin: number | null;
  repsMax: number | null;
  restSeconds: number | null;
}

/** "1:30" for 90 seconds. */
export function formatRest(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

/** "8–12", "10", or "até a falha" when no reps are set. */
export function formatReps(repsMin: number | null, repsMax: number | null): string {
  if (repsMin == null && repsMax == null) return 'até a falha';
  if (repsMin == null || repsMax == null || repsMin === repsMax) return String(repsMin ?? repsMax);
  return `${repsMin}–${repsMax}`;
}

/**
 * Summary shown under each exercise, as in Figma: "4 × 8–12 · descanso 1:30".
 * Warm-up and preparation sets come first, in the order they are done:
 * "2 aquec. · 1 prep. · 4 × 8–12 · descanso 1:30".
 */
export function formatTargets({
  warmupSets,
  prepSets,
  targetSets,
  repsMin,
  repsMax,
  restSeconds,
}: Targets): string {
  const parts: string[] = [];
  if (warmupSets > 0) parts.push(`${warmupSets} aquec.`);
  if (prepSets > 0) parts.push(`${prepSets} prep.`);
  parts.push(`${targetSets} × ${formatReps(repsMin, repsMax)}`);
  if (restSeconds) parts.push(`descanso ${formatRest(restSeconds)}`);
  return parts.join(' · ');
}

/** Keeps targets valid: at least one working set, reps min ≤ max, other counts ≥ 0. */
export function normalizeTargets(targets: Targets): Targets {
  const clamp = (value: number | null, min: number) =>
    value == null || Number.isNaN(value) ? null : Math.max(min, Math.round(value));
  let repsMin = clamp(targets.repsMin, 1);
  let repsMax = clamp(targets.repsMax, 1);
  if (repsMin != null && repsMax != null && repsMin > repsMax) {
    [repsMin, repsMax] = [repsMax, repsMin];
  }
  return {
    warmupSets: clamp(targets.warmupSets, 0) ?? 0,
    prepSets: clamp(targets.prepSets, 0) ?? 0,
    targetSets: clamp(targets.targetSets, 1) ?? 1,
    repsMin,
    repsMax,
    restSeconds: clamp(targets.restSeconds, 0),
  };
}

/** Name for a new routine: "Treino A", "Treino B"… skipping names already used. */
export function nextRoutineName(existingNames: readonly string[]): string {
  const used = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  for (let i = 0; i < 26; i++) {
    const name = `Treino ${String.fromCharCode(65 + i)}`;
    if (!used.has(name.toLowerCase())) return name;
  }
  return `Treino ${existingNames.length + 1}`;
}
