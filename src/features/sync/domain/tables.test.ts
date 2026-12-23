import { pullSince } from './tables';

describe('pullSince', () => {
  it('starts from scratch without a cursor', () => {
    expect(pullSince(null)).toBeNull();
  });

  it('moves the cursor back a minute and accepts Postgres microseconds', () => {
    expect(pullSince('2026-12-23T02:00:30.123456+00:00')).toBe('2026-12-23T01:59:30.123Z');
  });
});
