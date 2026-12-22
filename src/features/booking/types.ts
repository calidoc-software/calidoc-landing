import type { Money } from "@/features/doctors";

/** Persona que se atiende en la cita (hoy siempre el titular de la cuenta). */
export type AppointmentPatient = {
  firstName: string;
  lastName: string;
  /** Celular peruano sin el prefijo +51. */
  mobile: string;
};

/** Cita del paciente, con los datos de la persona atendida guardados al reservar. */
export type PatientAppointment = {
  id: string;
  /** Pendiente de pago y dentro del plazo: se pueden editar sus datos y pagarla. */
  awaitingPayment: boolean;
  /** El pago se capturó: la cita está confirmada. */
  paid: boolean;
  price: Money;
  patient: AppointmentPatient;
};

/** Datos para pagar la cita (`/payment/checkout`). */
export type CheckoutInfo = {
  paymentId: string;
  total: Money;
  /** Fin del plazo para pagar, ISO 8601: pasado ese momento la reserva vence. */
  expiresAt: string;
};

export type SavedCard = {
  id: string;
  /** Marca tal como la entrega la pasarela ("Visa", "Mastercard"…). */
  brand: string;
  last4: string;
  type: "credit" | "debit";
  alias: string | null;
  isDefault: boolean;
};
