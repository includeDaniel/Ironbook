import { eq } from 'drizzle-orm';

import { settings, type WeightUnit } from '@/db/schema';
import type { Database } from '@/db/types';

const SETTINGS_ID = 1;

export interface Preferences {
  weightUnit: WeightUnit;
}

const DEFAULTS: Preferences = { weightUnit: 'kg' };

/** The single settings row. Reading never writes; the row is created on the first change. */
export function createSettingsRepository(db: Database) {
  return {
    get(): Preferences {
      const row = db
        .select({ weightUnit: settings.weightUnit })
        .from(settings)
        .where(eq(settings.id, SETTINGS_ID))
        .get();
      return row ?? DEFAULTS;
    },

    update(changes: Partial<Preferences>): void {
      db.insert(settings)
        .values({ id: SETTINGS_ID, ...changes })
        .onConflictDoUpdate({ target: settings.id, set: { ...changes, updatedAt: new Date() } })
        .run();
    },
  };
}
