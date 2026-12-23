import { formatLastSync } from './format';

const now = new Date(2026, 11, 23, 14, 30).getTime();

describe('formatLastSync', () => {
  it.each([
    [null, 'Ainda não sincronizado'],
    [now - 20_000, 'Sincronizado agora há pouco'],
    [now - 12 * 60_000, 'Sincronizado há 12 min'],
    [new Date(2026, 11, 23, 9, 5).getTime(), 'Sincronizado hoje às 09:05'],
    [new Date(2026, 11, 22, 21, 40).getTime(), 'Sincronizado ontem às 21:40'],
    [new Date(2026, 11, 2, 7, 0).getTime(), 'Sincronizado em 02/12 às 07:00'],
  ])('formats %p', (at, expected) => {
    expect(formatLastSync(at, now)).toBe(expected);
  });
});
