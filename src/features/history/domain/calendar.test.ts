import { formatMonth, formatShortDate, weekdayLetters } from '@/features/home/domain/week';

import { addMonths, isSameDay, monthGrid, startOfMonth } from './calendar';

describe('calendar', () => {
  it('lays out December 2026 starting on Monday', () => {
    const rows = monthGrid(new Date(2026, 11, 17), 1);
    expect(rows).toHaveLength(5);
    // December 1st, 2026 is a Tuesday.
    expect(rows[0].map((d) => d?.getDate() ?? null)).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(rows[4].map((d) => d?.getDate() ?? null)).toEqual([28, 29, 30, 31, null, null, null]);
  });

  it('lays out a month starting on Sunday', () => {
    const rows = monthGrid(new Date(2026, 11, 1), 0);
    expect(rows[0].map((d) => d?.getDate() ?? null)).toEqual([null, null, 1, 2, 3, 4, 5]);
  });

  it('moves between months', () => {
    expect(startOfMonth(new Date(2026, 11, 17))).toEqual(new Date(2026, 11, 1));
    expect(addMonths(new Date(2026, 11, 1), 1)).toEqual(new Date(2027, 0, 1));
    expect(addMonths(new Date(2027, 0, 1), -1)).toEqual(new Date(2026, 11, 1));
    expect(isSameDay(new Date(2026, 11, 17, 8), new Date(2026, 11, 17, 22))).toBe(true);
  });

  it('formats labels in Portuguese', () => {
    expect(formatMonth(new Date(2026, 11, 1))).toBe('Dezembro 2026');
    expect(formatShortDate(new Date(2026, 11, 16))).toBe('Qua, 16 dez');
    expect(weekdayLetters(1).join('')).toBe('STQQSSD');
    expect(weekdayLetters(0).join('')).toBe('DSTQQSS');
  });
});
