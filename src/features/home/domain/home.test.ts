import { estimateMinutes, greeting, nextRoutineId } from './next-workout';
import { formatLongDate, startOfWeek, weekDays } from './week';

describe('nextRoutineId', () => {
  it('follows the last routine trained and wraps around', () => {
    expect(nextRoutineId(['a', 'b', 'c'], null)).toBe('a');
    expect(nextRoutineId(['a', 'b', 'c'], 'a')).toBe('b');
    expect(nextRoutineId(['a', 'b', 'c'], 'c')).toBe('a');
    expect(nextRoutineId(['a', 'b'], 'deleted')).toBe('a');
    expect(nextRoutineId([], 'a')).toBeUndefined();
  });
});

describe('estimateMinutes', () => {
  it('adds work and rest for every set, rounded to 5 minutes', () => {
    const item = { warmupSets: 1, prepSets: 0, targetSets: 4, restSeconds: 90 };
    // 6 exercises × 5 sets × 130 s = 65 min
    expect(estimateMinutes({ exercises: Array(6).fill(item) })).toBe(65);
    expect(estimateMinutes({ exercises: [] })).toBe(5);
  });
});

describe('greeting', () => {
  it('depends on the hour', () => {
    expect(greeting(new Date(2026, 11, 21, 9))).toBe('Bom dia');
    expect(greeting(new Date(2026, 11, 21, 16))).toBe('Boa tarde');
    expect(greeting(new Date(2026, 11, 21, 22))).toBe('Boa noite');
  });
});

describe('week', () => {
  const thursday = new Date(2026, 11, 17, 15);

  it('starts the week on Monday or Sunday', () => {
    expect(startOfWeek(thursday, 1)).toEqual(new Date(2026, 11, 14));
    expect(startOfWeek(thursday, 0)).toEqual(new Date(2026, 11, 13));
  });

  it('marks today and the days with a workout', () => {
    const days = weekDays(thursday, 1, [new Date(2026, 11, 15, 19), new Date(2026, 11, 16, 7)]);
    expect(days.map((d) => d.date.getDate())).toEqual([14, 15, 16, 17, 18, 19, 20]);
    expect(days.map((d) => d.letter).join('')).toBe('STQQSSD');
    expect(days.filter((d) => d.trained).map((d) => d.date.getDate())).toEqual([15, 16]);
    expect(days.find((d) => d.isToday)?.date.getDate()).toBe(17);
  });

  it('formats the date as in the header', () => {
    expect(formatLongDate(thursday)).toBe('Quinta, 17 de dezembro');
  });
});
