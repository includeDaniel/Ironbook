const pad = (value: number) => String(value).padStart(2, '0');

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** "Última sincronização" text, in the device's time zone. */
export function formatLastSync(at: number | null, now: number): string {
  if (at === null) return 'Ainda não sincronizado';
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return 'Sincronizado agora há pouco';
  if (minutes < 60) return `Sincronizado há ${minutes} min`;

  const date = new Date(at);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(date, today)) return `Sincronizado hoje às ${time}`;
  if (sameDay(date, yesterday)) return `Sincronizado ontem às ${time}`;
  return `Sincronizado em ${pad(date.getDate())}/${pad(date.getMonth() + 1)} às ${time}`;
}
