import type { WeightUnit } from '@/db/schema';
import { formatWeight, parseWeight } from '@/features/workouts/domain/format';

export type { WeightUnit };

/** Exact by definition (international avoirdupois pound). */
export const KG_PER_LB = 0.45359237;

export const WEIGHT_UNIT_OPTIONS: readonly { id: WeightUnit; label: string }[] = [
  { id: 'kg', label: 'Quilos (kg)' },
  { id: 'lb', label: 'Libras (lb)' },
];

/** Converts a stored weight (always kg) to the unit shown to the user. */
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

/** Converts a weight typed in the user's unit to kg for storage. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}

/**
 * Formatting helpers bound to one unit. Weights are always stored in kg; only
 * what the user sees and types changes with the unit.
 */
export interface WeightFormat {
  unit: WeightUnit;
  /** "62,5" in the user's unit, without the unit. */
  number: (kg: number, maxDecimals?: number) => string;
  /** "62,5 kg" or "137,8 lb". */
  weight: (kg: number, maxDecimals?: number) => string;
  /** Total volume, rounded to whole units: "9.870 kg". */
  volume: (kg: number) => string;
  /** "60 × 10", "12" without weight, "–" when empty. */
  setPair: (kg: number | null, reps: number | null) => string;
  /** What the user typed, in their unit, converted to kg. Empty or invalid → null. */
  parse: (text: string) => number | null;
}

export function createWeightFormat(unit: WeightUnit): WeightFormat {
  const number = (kg: number, maxDecimals = 2) => formatWeight(fromKg(kg, unit), maxDecimals);
  return {
    unit,
    number,
    weight: (kg, maxDecimals) => `${number(kg, maxDecimals)} ${unit}`,
    volume: (kg) => `${formatWeight(Math.round(fromKg(kg, unit)), 0)} ${unit}`,
    setPair: (kg, reps) => {
      if (reps == null && kg == null) return '–';
      if (kg == null) return String(reps);
      return `${number(kg)} × ${reps ?? '–'}`;
    },
    parse: (text) => {
      const value = parseWeight(text);
      return value == null ? null : toKg(value, unit);
    },
  };
}
