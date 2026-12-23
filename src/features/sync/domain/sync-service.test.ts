import { AUTO_SYNC_INTERVAL_MS, createSyncService, type SyncServiceOptions } from './sync-service';

function setup(overrides: Partial<SyncServiceOptions> = {}) {
  let saved: number | null = null;
  let clock = 1_000_000;
  const run = jest.fn().mockResolvedValue({ pushed: 0, pulled: 0 });
  const service = createSyncService({
    getUserId: async () => 'user-1',
    run,
    loadLastSync: () => saved,
    saveLastSync: (at) => {
      saved = at;
    },
    now: () => clock,
    ...overrides,
  });
  return { service, run, tick: (ms: number) => (clock += ms), saved: () => saved };
}

describe('createSyncService', () => {
  it('records the time of a successful sync', async () => {
    const { service, run, saved } = setup();
    await service.sync();
    expect(run).toHaveBeenCalledWith('user-1');
    expect(service.status()).toEqual({ syncing: false, lastSyncedAt: 1_000_000, error: null });
    expect(saved()).toBe(1_000_000);
  });

  it('does nothing when nobody is logged in', async () => {
    const { service, run } = setup({ getUserId: async () => null });
    await service.sync();
    expect(run).not.toHaveBeenCalled();
  });

  it('shows a message when the sync fails', async () => {
    const { service } = setup({ run: jest.fn().mockRejectedValue(new Error('offline')) });
    await service.sync();
    expect(service.status().error).toMatch(/Não foi possível sincronizar/);
    expect(service.status().lastSyncedAt).toBeNull();
  });

  it('runs once more when asked during a sync, never in parallel', async () => {
    let release!: () => void;
    const run = jest
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (release = () => resolve({}))))
      .mockResolvedValue({});
    const { service } = setup({ run });
    const first = service.sync();
    await Promise.resolve();
    await Promise.resolve();
    const second = service.sync();
    const third = service.sync();
    expect(run).toHaveBeenCalledTimes(1);
    release();
    await Promise.all([first, second, third]);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('skips automatic syncs shortly after the last one', async () => {
    const { service, run, tick } = setup();
    await service.syncIfStale();
    tick(AUTO_SYNC_INTERVAL_MS - 1);
    await service.syncIfStale();
    expect(run).toHaveBeenCalledTimes(1);
    tick(1);
    await service.syncIfStale();
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('notifies subscribers', async () => {
    const { service } = setup();
    const listener = jest.fn();
    const unsubscribe = service.subscribe(listener);
    await service.sync();
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });
});
