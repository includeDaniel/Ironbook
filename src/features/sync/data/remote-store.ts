import type { SupabaseClient } from '@supabase/supabase-js';

import type { SyncRow, SyncTable } from '../domain/tables';

const PAGE_SIZE = 1000;

export interface RemotePage {
  rows: SyncRow[];
  /** Largest `server_updated_at` among the rows (ISO), or null when there were none. */
  latest: string | null;
}

/** The cloud side of the backup. Same shape as the fake used in tests. */
export interface RemoteSyncStore {
  push(table: SyncTable, rows: SyncRow[]): Promise<void>;
  /** Every row of the account changed at or after `since` (ISO), or all rows. */
  pull(table: SyncTable, since: string | null): Promise<RemotePage>;
}

export function createRemoteSyncStore(client: SupabaseClient): RemoteSyncStore {
  return {
    async push(table, rows) {
      if (rows.length === 0) return;
      // `user_id` is filled in by the database from the login.
      const { error } = await client.from(table.name).upsert(rows, { onConflict: 'id' });
      if (error) throw new Error(`push ${table.name}: ${error.message}`);
    },

    async pull(table, since) {
      const rows: SyncRow[] = [];
      let latest: string | null = null;
      for (let from = 0; ; from += PAGE_SIZE) {
        let query = client
          .from(table.name)
          .select([...table.columns, 'server_updated_at'].join(','))
          .order('server_updated_at')
          .order('id')
          .range(from, from + PAGE_SIZE - 1);
        if (since) query = query.gte('server_updated_at', since);
        const { data, error } = await query;
        if (error) throw new Error(`pull ${table.name}: ${error.message}`);
        const page = (data ?? []) as unknown as (SyncRow & { server_updated_at: string })[];
        for (const { server_updated_at: serverUpdatedAt, ...row } of page) {
          rows.push(row);
          if (!latest || serverUpdatedAt > latest) latest = serverUpdatedAt;
        }
        if (page.length < PAGE_SIZE) break;
      }
      return { rows, latest };
    },
  };
}
