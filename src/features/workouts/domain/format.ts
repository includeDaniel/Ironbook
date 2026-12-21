/** Number formatting for workouts, in Brazilian Portuguese ("62,5 kg", "9.870 kg"). */

function groupThousands(integer: string): string {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** "62,5", "60", "82,7" (with maxDecimals 1). Trailing zeros are dropped. */
export function formatWeight(kg: number, maxDecimals = 2): string {
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(kg * factor) / factor;
  const [integer, decimals] = String(Math.abs(rounded)).split('.');
  const sign = rounded < 0 ? '-' : '';
  return `${sign}${groupThousands(integer)}${decimals ? `,${decimals}` : ''}`;
}

/** Parses what the user typed: "62,5" or "62.5" → 62.5. Empty or invalid → null. */
export function parseWeight(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!normalized) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

/** Parses a whole number of reps. Empty or invalid → null. */
export function parseReps(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

/** "9.870 kg" */
export function formatVolume(kg: number): string {
  return `${formatWeight(Math.round(kg), 0)} kg`;
}

/** Stopwatch: "4:05", "32:15", "1:02:03". */
export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`;
  return `${minutes}:${seconds}`;
}

/** Duration for summaries: "58 min", "1 h 05", "3 h". */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} h` : `${hours} h ${String(minutes).padStart(2, '0')}`;
}

/** A logged set as shown in the "Anterior" column: "60 × 10", or "12" without weight. */
export function formatSetPair(weightKg: number | null, reps: number | null): string {
  if (reps == null && weightKg == null) return '–';
  if (weightKg == null) return String(reps);
  return `${formatWeight(weightKg)} × ${reps ?? '–'}`;
}

/** "+6%", "−3%", "0%". */
export function formatPercentChange(fraction: number): string {
  const percent = Math.round(fraction * 100);
  if (percent > 0) return `+${percent}%`;
  if (percent < 0) return `−${Math.abs(percent)}%`;
  return '0%';
}
