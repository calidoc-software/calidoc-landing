const DAY_MS = 24 * 60 * 60 * 1000;

export type SlotGroup = {
  /** "Hoy", "Mañana", "Jueves" (esta semana) o "Lun. 5 ene." (más adelante). */
  label: string;
  slots: { iso: string; time: string }[];
};

const dayKey = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function dayLabel(date: Date, timeZone: string, now: Date): string {
  const key = dayKey(date, timeZone);
  if (key === dayKey(now, timeZone)) return "Hoy";
  if (key === dayKey(new Date(now.getTime() + DAY_MS), timeZone)) return "Mañana";
  const daysAway = (Date.parse(key) - Date.parse(dayKey(now, timeZone))) / DAY_MS;
  const format: Intl.DateTimeFormatOptions =
    daysAway < 7
      ? { timeZone, weekday: "long" }
      : { timeZone, weekday: "short", day: "numeric", month: "short" };
  return capitalize(new Intl.DateTimeFormat("es-PE", format).format(date));
}

/**
 * Agrupa los próximos horarios de una sede por día, en la zona horaria de la sede, con la hora en
 * formato de 24 h ("14:00").
 */
export function groupSlotsByDay(slots: string[], timeZone: string, now = new Date()): SlotGroup[] {
  const time = new Intl.DateTimeFormat("es-PE", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const groups: SlotGroup[] = [];
  for (const iso of slots) {
    const date = new Date(iso);
    const label = dayLabel(date, timeZone, now);
    const slot = { iso, time: time.format(date) };
    const last = groups.at(-1);
    if (last?.label === label) last.slots.push(slot);
    else groups.push({ label, slots: [slot] });
  }
  return groups;
}

// Las fechas `yyyy-MM-dd` de la agenda ya son días calendario de la sede: se formatean en UTC
// para que la zona del navegador no las corra un día.
const dateOf = (date: string) => new Date(`${date}T00:00:00Z`);
const withoutDot = (text: string) => text.replace(".", "");

/** "Lun" (botones de fecha del modal). */
export function weekdayLabel(date: string): string {
  const weekday = new Intl.DateTimeFormat("es-PE", { timeZone: "UTC", weekday: "short" });
  return capitalize(withoutDot(weekday.format(dateOf(date))));
}

/** "Diciembre 2026" (cabecera de la semana en el modal). */
export function monthLabel(date: string): string {
  const value = dateOf(date);
  const month = new Intl.DateTimeFormat("es-PE", { timeZone: "UTC", month: "long" });
  return `${capitalize(month.format(value))} ${value.getUTCFullYear()}`;
}

/** Día del mes (21). */
export function dayOfMonth(date: string): number {
  return dateOf(date).getUTCDate();
}

/** "Lunes 21 dic." (resumen del pie del modal). */
export function longDateLabel(date: string): string {
  const value = dateOf(date);
  const weekday = new Intl.DateTimeFormat("es-PE", { timeZone: "UTC", weekday: "long" });
  const month = new Intl.DateTimeFormat("es-PE", { timeZone: "UTC", month: "short" });
  return `${capitalize(weekday.format(value))} ${value.getUTCDate()} ${month.format(value).toLowerCase()}`;
}
