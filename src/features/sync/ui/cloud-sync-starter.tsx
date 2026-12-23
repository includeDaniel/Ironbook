import { useEffect } from 'react';

import { startCloudSync } from './cloud-sync';

/** Starts the automatic backup. Render it inside the DatabaseProvider. */
export function CloudSyncStarter() {
  useEffect(() => startCloudSync(), []);
  return null;
}
