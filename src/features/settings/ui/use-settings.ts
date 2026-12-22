import { useMemo } from 'react';

import { db } from '@/db/client';
import { useDatabaseVersion } from '@/db/use-database-version';

import { createSettingsRepository } from '../data/settings-repository';
import { createWeightFormat, type WeightFormat } from '../domain/weight-unit';

export const settingsRepository = createSettingsRepository(db);

export function useSettings() {
  const version = useDatabaseVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => settingsRepository.get(), [version]);
}

/** Formats and parses weights in the unit the user picked in Ajustes. */
export function useWeightFormat(): WeightFormat {
  const { weightUnit } = useSettings();
  return useMemo(() => createWeightFormat(weightUnit), [weightUnit]);
}
