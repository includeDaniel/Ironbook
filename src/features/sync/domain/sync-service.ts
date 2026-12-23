import type { SyncResult } from './sync';

export interface SyncStatus {
  syncing: boolean;
  /** When the last successful sync ended (ms), for "última sincronização". */
  lastSyncedAt: number | null;
  /** pt-BR message of the last failure, cleared by the next success. */
  error: string | null;
}

export interface SyncServiceOptions {
  /** The logged-in user id, or null when nobody is logged in. */
  getUserId: () => Promise<string | null>;
  run: (userId: string) => Promise<SyncResult>;
  /** Saved last sync time, so it survives restarts. */
  loadLastSync: () => number | null;
  saveLastSync: (at: number) => void;
  now?: () => number;
}

/** Automatic syncs (opening the app) wait this long after the last one. */
export const AUTO_SYNC_INTERVAL_MS = 5 * 60_000;

/**
 * Runs one sync at a time and keeps its status for the screen. A request made
 * while a sync is running is folded into a second run right after it.
 */
export function createSyncService(options: SyncServiceOptions) {
  const now = options.now ?? Date.now;
  let status: SyncStatus = { syncing: false, lastSyncedAt: options.loadLastSync(), error: null };
  let running: Promise<void> | null = null;
  let again = false;
  const listeners = new Set<() => void>();

  const update = (next: Partial<SyncStatus>) => {
    status = { ...status, ...next };
    listeners.forEach((notify) => notify());
  };

  const once = async () => {
    const userId = await options.getUserId();
    if (!userId) return;
    update({ syncing: true });
    try {
      await options.run(userId);
      const at = now();
      options.saveLastSync(at);
      update({ syncing: false, lastSyncedAt: at, error: null });
    } catch {
      update({
        syncing: false,
        error: 'Não foi possível sincronizar. Confira sua conexão e tente de novo.',
      });
    }
  };

  const service = {
    status: () => status,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Syncs now, or right after the sync in progress. */
    sync(): Promise<void> {
      if (running) {
        again = true;
        return running;
      }
      running = (async () => {
        do {
          again = false;
          await once();
        } while (again);
      })().finally(() => {
        running = null;
      });
      return running;
    },

    /** Syncs unless one happened recently. For automatic triggers. */
    syncIfStale(): Promise<void> {
      const last = status.lastSyncedAt;
      if (last !== null && now() - last < AUTO_SYNC_INTERVAL_MS) return Promise.resolve();
      return service.sync();
    },
  };
  return service;
}

export type SyncService = ReturnType<typeof createSyncService>;
