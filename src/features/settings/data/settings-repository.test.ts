import { createTestDatabase } from '@/db/testing';

import { createSettingsRepository } from './settings-repository';

describe('settings repository', () => {
  it('defaults to kg before anything is saved', () => {
    const repository = createSettingsRepository(createTestDatabase());
    expect(repository.get()).toEqual({ weightUnit: 'kg' });
  });

  it('saves and updates the weight unit', () => {
    const repository = createSettingsRepository(createTestDatabase());
    repository.update({ weightUnit: 'lb' });
    expect(repository.get()).toEqual({ weightUnit: 'lb' });
    repository.update({ weightUnit: 'kg' });
    expect(repository.get()).toEqual({ weightUnit: 'kg' });
  });
});
