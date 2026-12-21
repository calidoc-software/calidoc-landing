import type { Money } from "../types";
import { SEARCH_TIME_ZONE } from "./availability";

const priceFormatters = new Map<string, Intl.NumberFormat>();

/** "S/ 80" (sin decimales si el monto es entero, "S/ 80.50" si no). */
export function formatPrice({ amount, currency }: Money): string {
  const key = `${currency}|${Number.isInteger(amount)}`;
  let formatter = priceFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("es-PE", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    });
    priceFormatters.set(key, formatter);
  }
  return formatter.format(amount);
}

const dayKey = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);

/**
 * "Disponible hoy · 9:00 a. m.", "Disponible mañana · 2:30 p. m.", "Disponible el lun. 28 dic.".
 * Los días se comparan en la zona horaria de la sede, no en la del navegador.
 */
export function nextAvailabilityLabel(
  iso: string,
  timeZone = SEARCH_TIME_ZONE,
  now = new Date(),
): string {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat("es-PE", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  if (dayKey(date, timeZone) === dayKey(now, timeZone)) return `Disponible hoy · ${time}`;
  if (dayKey(date, timeZone) === dayKey(tomorrow, timeZone)) return `Disponible mañana · ${time}`;
  const day = new Intl.DateTimeFormat("es-PE", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
  return `Disponible el ${day}`;
}
