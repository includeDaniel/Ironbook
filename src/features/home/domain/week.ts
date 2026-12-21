const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const WEEKDAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** Midnight (local time) of the first day of the week containing `date`. */
export function startOfWeek(date: Date, weekStartsOn: number): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (start.getDay() - weekStartsOn + 7) % 7;
  start.setDate(start.getDate() - offset);
  return start;
}

export interface WeekDay {
  date: Date;
  letter: string;
  isToday: boolean;
  trained: boolean;
}

/** The seven days of the week containing `today`, marking days with a workout. */
export function weekDays(
  today: Date,
  weekStartsOn: number,
  trainedDates: readonly Date[],
): WeekDay[] {
  const start = startOfWeek(today, weekStartsOn);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      date,
      letter: WEEKDAY_LETTERS[date.getDay()],
      isToday: sameDay(date, today),
      trained: trainedDates.some((trained) => sameDay(trained, date)),
    };
  });
}

/** "Quinta, 17 de dezembro" */
export function formatLongDate(date: Date): string {
  return `${WEEKDAY_NAMES[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
}
