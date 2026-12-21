// Fecha y hora de la cita en la zona de las sedes (Perú): "Jue. 3 de diciembre" · "2:20 p. m.".
const TIME_ZONE = "America/Lima";

const weekday = new Intl.DateTimeFormat("es-PE", { timeZone: TIME_ZONE, weekday: "short" });
const dayMonth = new Intl.DateTimeFormat("es-PE", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "long",
});
const time = new Intl.DateTimeFormat("es-PE", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function bookingDateLabel(iso: string): string {
  const date = new Date(iso);
  const day = weekday.format(date).replace(".", "");
  return `${capitalize(day)}. ${dayMonth.format(date)}`;
}

export function bookingTimeLabel(iso: string): string {
  return time.format(new Date(iso));
}

/** Total a pagar, siempre con dos decimales: "S/ 140.00". */
export function formatTotal({ amount, currency }: { amount: number; currency: string }): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}
