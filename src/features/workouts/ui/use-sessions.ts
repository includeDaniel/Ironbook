import { useEffect, useMemo, useState } from 'react';

import { db } from '@/db/client';
import { useDatabaseVersion } from '@/db/use-database-version';

import { createSessionRepository } from '../data/session-repository';

export const sessionRepository = createSessionRepository(db);

export function useSession(id: string) {
  const version = useDatabaseVersion();
  // `version` re-runs the query after writes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => sessionRepository.get(id), [id, version]);
}

export function useActiveSessionId() {
  const version = useDatabaseVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => sessionRepository.getActiveId(), [version]);
}

/** The current time, updated every `intervalMs` (for clocks and timers). */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
