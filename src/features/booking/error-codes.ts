/** Códigos de negocio de calidoc-api que el flujo de reserva maneja de forma explícita. */
export const BookingErrorCode = {
  /** El horario ya fue tomado por otra reserva. */
  SlotUnavailable: "APPOINTMENT_SLOT_UNAVAILABLE",
  /** El banco o Culqi rechazó el cobro; `detail` trae el mensaje para el usuario. */
  PaymentDeclined: "PAYMENT_DECLINED",
} as const;
