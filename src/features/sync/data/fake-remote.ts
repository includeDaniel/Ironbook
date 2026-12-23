import type { SyncRow } from '../domain/tables';
import type { RemoteSyncStore } from './remote-store';

/**
 * In-memory stand-in for the Supabase tables, for tests. Mirrors the server
 * rules: an older `updated_at` never replaces a newer row, and every accepted
 * write gets a new `server_updated_at`.
 */
export function createFakeRemote(): RemoteSyncStore & { rows(table: string): SyncRow[] } {
  const tables = new Map<string, Map<string, SyncRow & { server_updated_at: string }>>();
  let clock = Date.parse('2026-12-23T00:00:00Z');
  const table = (name: string) => {
    if (!tables.has(name)) tables.set(name, new Map());
    return tables.get(name)!;
  };

  return {
    async push({ name }, rows) {
      for (const row of rows) {
        const current = table(name).get(String(row.id));
        if (current && Number(current.updated_at) > Number(row.updated_at)) continue;
        clock += 1000;
        table(name).set(String(row.id), {
          ...row,
          server_updated_at: new Date(clock).toISOString(),
        });
      }
    },

    async pull({ name }, since) {
      const rows = [...table(name).values()]
        .filter((row) => !since || row.server_updated_at >= since)
        .sort((a, b) => a.server_updated_at.localeCompare(b.server_updated_at));
      return {
        rows: rows.map(({ server_updated_at: _, ...row }) => row),
        latest: rows.at(-1)?.server_updated_at ?? null,
      };
    },

    rows: (name) => [...table(name).values()].map(({ server_updated_at: _, ...row }) => row),
  };
}
