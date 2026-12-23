import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';

import { db } from '@/db/client';
import { supabase } from '@/lib/supabase';

import { createLocalSyncStore } from '../data/local-store';
import { createRemoteSyncStore } from '../data/remote-store';
import { runSync } from '../domain/sync';
import { createSyncService, type SyncStatus } from '../domain/sync-service';

const LAST_SYNC_KEY = 'ironbook.lastSyncAt';

export const cloudSync = createSyncService({
  async getUserId() {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  },
  run(userId) {
    if (!supabase) throw new Error('Supabase is not configured');
    return runSync(createLocalSyncStore(db), createRemoteSyncStore(supabase), userId);
  },
  loadLastSync() {
    const saved = Number(localStorage.getItem(LAST_SYNC_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : null;
  },
  saveLastSync(at) {
    localStorage.setItem(LAST_SYNC_KEY, String(at));
  },
});

/**
 * Syncs on login, when the app opens and when it comes back to the
 * foreground. Call once, after the database is ready.
 */
export function startCloudSync(): () => void {
  if (!supabase) return () => undefined;
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (!session) return;
    // Supabase asks not to await its own calls inside this callback.
    if (event === 'SIGNED_IN') setTimeout(() => void cloudSync.sync(), 0);
    if (event === 'INITIAL_SESSION') setTimeout(() => void cloudSync.syncIfStale(), 0);
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') void cloudSync.syncIfStale();
  });
  return () => {
    data.subscription.unsubscribe();
    appState.remove();
  };
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(cloudSync.subscribe, cloudSync.status);
}
