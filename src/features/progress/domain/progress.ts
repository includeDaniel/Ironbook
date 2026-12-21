import type { SetType } from '@/db/schema/activities';
import { startOfWeek } from '@/features/home/domain/week';
import { estimatedOneRepMax } from '@/features/workouts/domain/metrics';
import { sessionTotals } from '@/features/workouts/domain/summary';

/** A completed set of a saved workout, with what the progress screens need. */
export interface SetRow {
  sessionId: string;
  startedAt: Date;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: string;
  type: SetType;
  weightKg: number | null;
  reps: number | null;
}

export type ProgressRange = '8w' | '3m' | '1y';

export const RANGE_OPTIONS: { id: ProgressRange; label: string }[] = [
  { id: '8w', label: '8 semanas' },
  { id: '3m', label: '3 meses' },
  { id: '1y', label: '1 ano' },
];

export interface Bucket {
  start: Date;
  end: Date;
  label: string;
}

const MONTH_LABELS = [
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
];

/**
 * Chart columns ending with the current one: 8 or 13 weeks ("14/12" = week
 * starting Dec 14), or 12 months ("dez").
 */
export function rangeBuckets(range: ProgressRange, today: Date, weekStartsOn: number): Bucket[] {
  if (range === '1y') {
    return Array.from({ length: 12 }, (_, i) => {
      const start = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      return { start, end, label: MONTH_LABELS[start.getMonth()] };
    });
  }
  const weeks = range === '8w' ? 8 : 13;
  const current = startOfWeek(today, weekStartsOn);
  return Array.from({ length: weeks }, (_, i) => {
    const start = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() - 7 * (weeks - 1 - i),
    );
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    return { start, end, label: `${start.getDate()}/${start.getMonth() + 1}` };
  });
}

/** The same length of time right before the buckets, to compare with. */
export function previousPeriod(buckets: readonly Bucket[]): { start: Date; end: Date } {
  const start = buckets[0].start;
  const end = buckets[buckets.length - 1].end;
  return { start: new Date(start.getTime() - (end.getTime() - start.getTime())), end: start };
}

const inBucket = (date: Date, bucket: { start: Date; end: Date }) =>
  date >= bucket.start && date < bucket.end;

/** Volume of working sets per bucket. */
export function volumeByBucket(rows: readonly SetRow[], buckets: readonly Bucket[]): number[] {
  return buckets.map(
    (bucket) =>
      sessionTotals(
        rows
          .filter((row) => inBucket(row.startedAt, bucket))
          .map((row) => ({ ...row, isCompleted: true })),
      ).volumeKg,
  );
}

export function totalVolume(rows: readonly SetRow[]): number {
  return sessionTotals(rows.map((row) => ({ ...row, isCompleted: true }))).volumeKg;
}

/** Average workouts per week over the buckets' time span. */
export function workoutsPerWeek(rows: readonly SetRow[], buckets: readonly Bucket[]): number {
  const sessions = new Set(rows.map((row) => row.sessionId)).size;
  const span = buckets[buckets.length - 1].end.getTime() - buckets[0].start.getTime();
  const weeks = span / (7 * 24 * 60 * 60 * 1000);
  return weeks > 0 ? sessions / weeks : 0;
}

/** Groups shown in "Séries por grupo muscular". */
export const PROGRESS_GROUPS: { label: string; muscles: readonly string[] }[] = [
  { label: 'Pernas', muscles: ['quadriceps', 'hamstrings', 'adductors', 'abductors', 'calves'] },
  { label: 'Glúteos', muscles: ['glutes'] },
  { label: 'Costas', muscles: ['lats', 'middle back', 'lower back', 'traps'] },
  { label: 'Peito', muscles: ['chest'] },
  { label: 'Ombros', muscles: ['shoulders', 'neck'] },
  { label: 'Braços', muscles: ['biceps', 'triceps', 'forearms'] },
  { label: 'Abdômen', muscles: ['abdominals'] },
];

const isWorking = (type: SetType) => type !== 'warmup' && type !== 'preparation';

/** Working sets per muscle group (by the exercise's main muscle), most trained first. */
export function setsByMuscleGroup(rows: readonly SetRow[]): { label: string; sets: number }[] {
  return PROGRESS_GROUPS.map(({ label, muscles }) => ({
    label,
    sets: rows.filter((row) => isWorking(row.type) && muscles.includes(row.primaryMuscle)).length,
  }))
    .filter((group) => group.sets > 0)
    .sort((a, b) => b.sets - a.sets);
}

export interface ExerciseSession {
  sessionId: string;
  date: Date;
  /** Best estimated 1RM of the session's working sets. */
  estimatedOneRepMax: number;
  maxWeight: number;
  /** The working set with the best estimated 1RM, e.g. 62.5 × 10. */
  bestSet: { weightKg: number; reps: number } | null;
  workingSets: number;
}

/** One entry per session for an exercise, oldest first. */
export function exerciseSessions(rows: readonly SetRow[]): ExerciseSession[] {
  const bySession = new Map<string, SetRow[]>();
  for (const row of rows)
    bySession.set(row.sessionId, [...(bySession.get(row.sessionId) ?? []), row]);
  return [...bySession.entries()]
    .map(([sessionId, sets]) => {
      const working = sets.filter((set) => isWorking(set.type));
      let best: ExerciseSession['bestSet'] = null;
      let bestE1rm = 0;
      let maxWeight = 0;
      for (const set of working) {
        const entry = { weightKg: set.weightKg ?? 0, reps: set.reps ?? 0 };
        const e1rm = estimatedOneRepMax(entry);
        if (e1rm > bestE1rm) {
          bestE1rm = e1rm;
          best = entry;
        }
        if (entry.reps > 0) maxWeight = Math.max(maxWeight, entry.weightKg);
      }
      return {
        sessionId,
        date: sets[0].startedAt,
        estimatedOneRepMax: bestE1rm,
        maxWeight,
        bestSet: best,
        workingSets: working.length,
      };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export interface ExerciseOverview {
  exerciseId: string;
  name: string;
  sessions: number;
  /** Best estimated 1RM in the rows. */
  estimatedOneRepMax: number;
}

/** Exercises in the rows with how often they were done and their best 1RM, most done first. */
export function exerciseOverview(rows: readonly SetRow[]): ExerciseOverview[] {
  const byExercise = new Map<string, SetRow[]>();
  for (const row of rows)
    byExercise.set(row.exerciseId, [...(byExercise.get(row.exerciseId) ?? []), row]);
  return [...byExercise.entries()]
    .map(([exerciseId, sets]) => {
      const sessions = exerciseSessions(sets);
      return {
        exerciseId,
        name: sets[0].exerciseName,
        sessions: sessions.length,
        estimatedOneRepMax: Math.max(0, ...sessions.map((s) => s.estimatedOneRepMax)),
      };
    })
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name, 'pt-BR'));
}
