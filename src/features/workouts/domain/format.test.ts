import {
  formatDuration,
  formatElapsed,
  formatPercentChange,
  formatSetPair,
  formatVolume,
  formatWeight,
  parseReps,
  parseWeight,
} from './format';

describe('formatWeight', () => {
  it('uses a decimal comma and drops trailing zeros', () => {
    expect(formatWeight(62.5)).toBe('62,5');
    expect(formatWeight(60)).toBe('60');
    expect(formatWeight(82.666, 1)).toBe('82,7');
    expect(formatWeight(1250.25)).toBe('1.250,25');
  });
});

describe('parseWeight', () => {
  it('accepts comma or dot and rejects the rest', () => {
    expect(parseWeight('62,5')).toBe(62.5);
    expect(parseWeight(' 60.25 ')).toBe(60.25);
    expect(parseWeight('')).toBeNull();
    expect(parseWeight('abc')).toBeNull();
    expect(parseWeight('-5')).toBeNull();
  });
});

describe('parseReps', () => {
  it('accepts whole numbers only', () => {
    expect(parseReps('10')).toBe(10);
    expect(parseReps('')).toBeNull();
    expect(parseReps('8.5')).toBeNull();
  });
});

describe('formatVolume', () => {
  it('rounds and groups thousands', () => {
    expect(formatVolume(9870.4)).toBe('9.870 kg');
    expect(formatVolume(0)).toBe('0 kg');
  });
});

describe('formatElapsed', () => {
  it('shows minutes and seconds, and hours when needed', () => {
    expect(formatElapsed(245_000)).toBe('4:05');
    expect(formatElapsed(1_935_000)).toBe('32:15');
    expect(formatElapsed(3_723_000)).toBe('1:02:03');
    expect(formatElapsed(-5)).toBe('0:00');
  });
});

describe('formatDuration', () => {
  it('matches the summary style', () => {
    expect(formatDuration(58 * 60_000)).toBe('58 min');
    expect(formatDuration(65 * 60_000)).toBe('1 h 05');
    expect(formatDuration(190 * 60_000)).toBe('3 h 10');
    expect(formatDuration(120 * 60_000)).toBe('2 h');
  });
});

describe('formatSetPair', () => {
  it('shows weight × reps, or just reps', () => {
    expect(formatSetPair(60, 10)).toBe('60 × 10');
    expect(formatSetPair(null, 12)).toBe('12');
    expect(formatSetPair(null, null)).toBe('–');
  });
});

describe('formatPercentChange', () => {
  it('signs the rounded percentage', () => {
    expect(formatPercentChange(0.061)).toBe('+6%');
    expect(formatPercentChange(-0.03)).toBe('−3%');
    expect(formatPercentChange(0.001)).toBe('0%');
  });
});
