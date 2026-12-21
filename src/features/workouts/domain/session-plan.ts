import type { SetType } from '@/db/schema/activities';

export interface LoggedSet {
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  /** Used instead of reps by exercises measured in time. */
  durationSeconds?: number | null;
}

export interface PlanCounts {
  warmupSets: number;
  prepSets: number;
  targetSets: number;
}

/** Warm-up and preparation sets keep their own type; every other set is a working set. */
function bucketOf(type: SetType): 'warmup' | 'preparation' | 'normal' {
  return type === 'warmup' || type === 'preparation' ? type : 'normal';
}

/**
 * The sets a session starts with for one exercise: warm-up, then preparation,
 * then working sets, as planned in the routine. Each set is prefilled with the
 * matching set from the last time the exercise was done (same kind, same order),
 * falling back to the last set of that kind, so the user only edits what changed.
 */
export function planSets(counts: PlanCounts, previous: readonly LoggedSet[]): LoggedSet[] {
  const plan: LoggedSet[] = [];
  const kinds = [
    ['warmup', counts.warmupSets],
    ['preparation', counts.prepSets],
    ['normal', counts.targetSets],
  ] as const;
  for (const [type, count] of kinds) {
    const matching = previous.filter((set) => bucketOf(set.type) === type);
    for (let i = 0; i < count; i++) {
      const source = matching[i] ?? matching[matching.length - 1];
      plan.push({
        type,
        weightKg: source?.weightKg ?? null,
        reps: source?.reps ?? null,
        durationSeconds: source?.durationSeconds ?? null,
      });
    }
  }
  return plan;
}

/** For each set, the previous set shown in the "Anterior" column (same kind, same order). */
export function matchPrevious<T extends { type: SetType }>(
  sets: readonly T[],
  previous: readonly LoggedSet[],
): (LoggedSet | undefined)[] {
  const seen = { warmup: 0, preparation: 0, normal: 0 };
  return sets.map((set) => {
    const bucket = bucketOf(set.type);
    const index = seen[bucket]++;
    return previous.filter((p) => bucketOf(p.type) === bucket)[index];
  });
}

/** Labels for the "#" column: "A" for warm-up, "P" for preparation, 1, 2, 3… for working sets. */
export function setLabels(types: readonly SetType[]): string[] {
  let working = 0;
  return types.map((type) => {
    if (type === 'warmup') return 'A';
    if (type === 'preparation') return 'P';
    working += 1;
    return String(working);
  });
}
