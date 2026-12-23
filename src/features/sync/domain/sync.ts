import type { LocalSyncStore } from '../data/local-store';
import type { RemoteSyncStore } from '../data/remote-store';
import { pullSince, SYNC_TABLES, type SyncRow } from './tables';

const PUSH_BATCH = 500;

export interface SyncResult {
  pushed: number;
  pulled: number;
}

/**
 * One backup round: sends local changes, then brings in changes made on other
 * devices. Newer `updated_at` wins on both sides, so running it twice is safe.
 */
export async function runSync(
  local: LocalSyncStore,
  remote: RemoteSyncStore,
  userId: string,
): Promise<SyncResult> {
  let pushed = 0;
  for (const table of SYNC_TABLES) {
    const cursor = local.cursor(table.name, userId);
    let since = cursor.pushedUntil;
    for (;;) {
      const rows = local.changedSince(table, since, PUSH_BATCH);
      if (rows.length === 0) break;
      await remote.push(table, rows);
      pushed += rows.length;
      const last = Number(rows[rows.length - 1].updated_at);
      local.saveCursor(table.name, userId, {
        ...local.cursor(table.name, userId),
        pushedUntil: last,
      });
      if (rows.length < PUSH_BATCH) break;
      // Rows sharing the last timestamp are read again rather than skipped.
      since = last === since ? last + 1 : last;
    }
  }

  const batches: { table: (typeof SYNC_TABLES)[number]; rows: SyncRow[]; latest: string | null }[] =
    [];
  for (const table of SYNC_TABLES) {
    const { pulledUntil } = local.cursor(table.name, userId);
    const page = await remote.pull(table, pullSince(pulledUntil));
    batches.push({ table, rows: page.rows, latest: page.latest });
  }
  const pulled = local.apply(batches);
  for (const { table, latest } of batches) {
    if (!latest) continue;
    const cursor = local.cursor(table.name, userId);
    local.saveCursor(table.name, userId, { ...cursor, pulledUntil: latest });
  }

  return { pushed, pulled };
}
