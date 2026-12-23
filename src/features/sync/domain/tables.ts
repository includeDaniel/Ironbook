/**
 * The tables backed up to the cloud, in the order they are applied locally
 * (parents before children). Remote tables have the same names and columns,
 * plus `user_id` and `server_updated_at`; see supabase/migrations.
 */
export interface SyncTable {
  name: string;
  columns: readonly string[];
  /**
   * SQL condition (on the local table) for rows that may leave the device.
   * Bundled exercises are already on every device, and a workout in progress
   * is only sent once it is finished.
   */
  pushWhere?: string;
  /**
   * Foreign keys: column → parent table. A pulled row whose parent is missing
   * on this device is skipped (or, for an optional link, the link is dropped)
   * so one odd row can't block the whole sync.
   */
  parents?: Readonly<Record<string, { table: string; optional?: boolean }>>;
}

const AUDIT = ['created_at', 'updated_at', 'deleted_at'] as const;

const FINISHED_ACTIVITY = 'SELECT id FROM activity WHERE ended_at IS NOT NULL';
const FINISHED_SESSION = `SELECT id FROM strength_session WHERE activity_id IN (${FINISHED_ACTIVITY})`;
const FINISHED_ITEM = `SELECT id FROM session_exercise WHERE session_id IN (${FINISHED_SESSION})`;

export const SYNC_TABLES: readonly SyncTable[] = [
  {
    name: 'exercise',
    columns: [
      'id',
      'source_id',
      'name',
      'primary_muscle',
      'secondary_muscles',
      'equipment',
      'measurement_type',
      'instructions',
      'images',
      'video_url',
      'is_custom',
      ...AUDIT,
    ],
    pushWhere: 'is_custom = 1',
  },
  {
    name: 'routine',
    columns: ['id', 'name', 'position', 'color', 'is_archived', ...AUDIT],
  },
  {
    name: 'routine_exercise',
    columns: [
      'id',
      'routine_id',
      'exercise_id',
      'position',
      'warmup_sets',
      'prep_sets',
      'target_sets',
      'reps_min',
      'reps_max',
      'rest_seconds',
      'note',
      ...AUDIT,
    ],
    parents: { routine_id: { table: 'routine' }, exercise_id: { table: 'exercise' } },
  },
  {
    name: 'activity',
    columns: ['id', 'type', 'started_at', 'ended_at', 'note', ...AUDIT],
    pushWhere: 'ended_at IS NOT NULL',
  },
  {
    name: 'strength_session',
    columns: ['id', 'activity_id', 'routine_id', ...AUDIT],
    pushWhere: `activity_id IN (${FINISHED_ACTIVITY})`,
    parents: {
      activity_id: { table: 'activity' },
      routine_id: { table: 'routine', optional: true },
    },
  },
  {
    name: 'session_exercise',
    columns: [
      'id',
      'session_id',
      'exercise_id',
      'position',
      'target_reps_min',
      'target_reps_max',
      'rest_seconds',
      'note',
      ...AUDIT,
    ],
    pushWhere: `session_id IN (${FINISHED_SESSION})`,
    parents: { session_id: { table: 'strength_session' }, exercise_id: { table: 'exercise' } },
  },
  {
    name: 'exercise_set',
    columns: [
      'id',
      'session_exercise_id',
      'set_number',
      'weight_kg',
      'reps',
      'duration_seconds',
      'rpe',
      'type',
      'is_completed',
      ...AUDIT,
    ],
    pushWhere: `session_exercise_id IN (${FINISHED_ITEM})`,
    parents: { session_exercise_id: { table: 'session_exercise' } },
  },
  {
    name: 'personal_record',
    columns: ['id', 'exercise_id', 'type', 'value', 'set_id', 'achieved_at', ...AUDIT],
    parents: {
      exercise_id: { table: 'exercise' },
      set_id: { table: 'exercise_set', optional: true },
    },
  },
];

/** A row as stored in SQLite: timestamps in ms, booleans as 0/1, lists as JSON text. */
export type SyncRow = Record<string, string | number | null>;

/** Remote rows are read again a little before the cursor, in case a write committed late. */
export const PULL_OVERLAP_MS = 60_000;

/**
 * The pull cursor moved back by the overlap. Postgres returns microseconds
 * ("…:05.123456+00:00"), which JavaScript dates don't parse everywhere.
 */
export function pullSince(pulledUntil: string | null): string | null {
  if (!pulledUntil) return null;
  const normalized = pulledUntil.replace(/(\.\d{3})\d+/, '$1');
  const time = new Date(normalized).getTime();
  if (Number.isNaN(time)) return null;
  return new Date(time - PULL_OVERLAP_MS).toISOString();
}
