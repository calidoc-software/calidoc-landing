/** Zona horaria de la búsqueda: las fechas del filtro son días calendario en Perú. */
export const SEARCH_TIME_ZONE = "America/Lima";

/** Opciones del filtro de disponibilidad (`?disponibilidad=`), en el orden del menú de Penpot. */
export const AVAILABILITY_OPTIONS = {
  cualquiera: "Cualquier fecha",
  hoy: "Hoy",
  manana: "Mañana",
  "7d": "Próximos 7 días",
  "30d": "Próximos 30 días",
} as const;

export type Availability = keyof typeof AVAILABILITY_OPTIONS;

export const DEFAULT_AVAILABILITY: Availability = "7d";

export function parseAvailability(value: string | undefined): Availability {
  return value && value in AVAILABILITY_OPTIONS ? (value as Availability) : DEFAULT_AVAILABILITY;
}

/** Rango de fechas (`yyyy-MM-dd`, ambos inclusive) que se envía a la API como `From`/`To`. */
export type DateRange = { from: string; to: string };

// "en-CA" formatea como yyyy-MM-dd, el formato `date` de la API.
const isoDate = new Intl.DateTimeFormat("en-CA", { timeZone: SEARCH_TIME_ZONE });

/** Hoy en Lima, `yyyy-MM-dd`. */
export function todayInLima(now = new Date()): string {
  return isoDate.format(now);
}

/** Día calendario (`yyyy-MM-dd`) de un instante en la zona de la sede. */
export function dateInZone(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));
}

/** Días entre dos fechas `yyyy-MM-dd` (positivo si `to` es posterior). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Suma días a una fecha `yyyy-MM-dd`. */
export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/**
 * Convierte la opción en fechas relativas a hoy (en Lima). Se calcula en cada búsqueda, no se guarda
 * en la URL: un link compartido sigue significando "los próximos 7 días" el día que se abra.
 * "Cualquier fecha" no envía rango (la API devuelve doctores con agenda configurada).
 */
export function availabilityRange(
  availability: Availability,
  now = new Date(),
): DateRange | undefined {
  const today = isoDate.format(now);
  switch (availability) {
    case "cualquiera":
      return undefined;
    case "hoy":
      return { from: today, to: today };
    case "manana": {
      const tomorrow = addDays(today, 1);
      return { from: tomorrow, to: tomorrow };
    }
    case "7d":
      return { from: today, to: addDays(today, 6) };
    case "30d":
      return { from: today, to: addDays(today, 29) };
  }
}
