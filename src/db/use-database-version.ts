import { addDatabaseChangeListener } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';

let version = 0;
const listeners = new Set<() => void>();
let subscription: { remove: () => void } | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  subscription ??= addDatabaseChangeListener(() => {
    version += 1;
    listeners.forEach((notify) => notify());
  });
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      subscription?.remove();
      subscription = null;
    }
  };
}

/**
 * A number that changes after every write to the database. Add it to a
 * `useMemo` dependency list to re-run a query when data changes.
 */
export function useDatabaseVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}
