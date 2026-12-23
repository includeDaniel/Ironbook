import { eq, sql } from 'drizzle-orm';

import { syncState } from '@/db/schema';
import type { Database } from '@/db/types';

import type { SyncRow, SyncTable } from '../domain/tables';

export interface SyncCursor {
  pushedUntil: number;
  pulledUntil: string | null;
}

/** Reads local changes for the backup and applies changes that came from it. */
export function createLocalSyncStore(db: Database) {
  const identifier = (name: string) => sql.raw(`"${name}"`);
  const columnList = (table: SyncTable) => sql.raw(table.columns.map((c) => `"${c}"`).join(', '));

  return {
    /** Rows changed at or after `since` (ms) that may leave the device, oldest first. */
    changedSince(table: SyncTable, since: number, limit: number): SyncRow[] {
      const extra = table.pushWhere ? sql.raw(` AND (${table.pushWhere})`) : sql.raw('');
      return db.all<SyncRow>(
        sql`SELECT ${columnList(table)} FROM ${identifier(table.name)}
            WHERE updated_at >= ${since}${extra}
            ORDER BY updated_at, id LIMIT ${limit}`,
      );
    },

    /**
     * Applies remote rows, parents first, in one transaction. A row only replaces
     * the local one when it is newer. Rows whose parent this device doesn't have
     * (an exercise from a newer app version, say) are skipped instead of
     * breaking the whole sync.
     */
    apply(batches: { table: SyncTable; rows: SyncRow[] }[]): number {
      let applied = 0;
      db.transaction((tx) => {
        tx.run(sql`PRAGMA defer_foreign_keys = ON`);
        for (const { table, rows } of batches) {
          const updates = sql.raw(
            table.columns
              .filter((c) => c !== 'id')
              .map((c) => `"${c}" = excluded."${c}"`)
              .join(', '),
          );
          for (const remoteRow of rows) {
            const row = { ...remoteRow };
            let orphan = false;
            for (const [column, parent] of Object.entries(table.parents ?? {})) {
              if (row[column] === null || row[column] === undefined) continue;
              const exists = tx.get<{ found: number }>(
                sql`SELECT 1 AS found FROM ${identifier(parent.table)} WHERE id = ${row[column]}`,
              );
              if (exists) continue;
              if (parent.optional) row[column] = null;
              else orphan = true;
            }
            if (orphan) continue;
            const values = sql.join(
              table.columns.map((c) => sql`${row[c] ?? null}`),
              sql`, `,
            );
            tx.run(
              sql`INSERT INTO ${identifier(table.name)} (${columnList(table)}) VALUES (${values})
                  ON CONFLICT(id) DO UPDATE SET ${updates}
                  WHERE excluded.updated_at > ${identifier(table.name)}.updated_at`,
            );
            applied += 1;
          }
        }
      });
      return applied;
    },

    /** Where the last sync of `table` stopped. Another account starts from scratch. */
    cursor(tableName: string, userId: string): SyncCursor {
      const row = db.select().from(syncState).where(eq(syncState.tableName, tableName)).get();
      if (!row || row.userId !== userId) return { pushedUntil: 0, pulledUntil: null };
      return { pushedUntil: row.pushedUntil, pulledUntil: row.pulledUntil };
    },

    saveCursor(tableName: string, userId: string, cursor: SyncCursor): void {
      db.insert(syncState)
        .values({ tableName, userId, ...cursor })
        .onConflictDoUpdate({ target: syncState.tableName, set: { userId, ...cursor } })
        .run();
    },
  };
}

export type LocalSyncStore = ReturnType<typeof createLocalSyncStore>;
