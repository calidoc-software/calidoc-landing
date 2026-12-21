/** Códigos de negocio de calidoc-api que el flujo de reserva maneja de forma explícita. */
export const BookingErrorCode = {
  /** El horario ya fue tomado por otra reserva. */
  SlotUnavailable: "APPOINTMENT_SLOT_UNAVAILABLE",
} as const;
