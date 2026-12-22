import "server-only";
import { ApiError, api } from "@/shared/lib/api";
import type { AppointmentPatient, CheckoutInfo, PatientAppointment, SavedCard } from "../types";

type AppointmentPatientDto = {
  isForSelf: boolean;
  patientFirstName: string;
  patientLastName: string;
  patientBirthDate: string | null;
  contactPhone: string;
  notes: string | null;
};

type ScheduleAppointmentDto = {
  appointmentId: string;
  paymentId: string;
  amount: number;
  currency: string;
  checkoutExpiresAtUtc: string;
};

type PatientAppointmentDto = AppointmentPatientDto & {
  id: string;
  status: string;
  paymentStatus: string | null;
  paymentDeadlineUtc: string | null;
  consultationPrice: { amount: number; currency: string };
};

type CheckoutDto = {
  appointmentPaymentId: string;
  amount: number;
  currency: string;
  checkoutExpiresAt: string;
};

type SavedCardDto = {
  id: string;
  brand: string;
  last4: string;
  cardType: "Credit" | "Debit";
  expiryMonth: number | null;
  expiryYear: number | null;
  alias: string | null;
  isDefault: boolean;
};

/** Por ahora la cita siempre es para el titular ("Para otra persona" aún no está disponible). */
function toPatientDto(patient: AppointmentPatient): AppointmentPatientDto {
  return {
    isForSelf: true,
    patientFirstName: patient.firstName,
    patientLastName: patient.lastName,
    patientBirthDate: null,
    contactPhone: `+51${patient.mobile}`,
    notes: null,
  };
}

/** Reserva el horario y crea el pago pendiente; la reserva vence si no se paga a tiempo. */
export async function scheduleAppointment(
  token: string,
  data: { locationId: string; slotIso: string; patient: AppointmentPatient },
): Promise<string> {
  const response = await api.post<ScheduleAppointmentDto>(
    "/Appointments",
    { doctorLocationId: data.locationId, scheduledAt: data.slotIso, ...toPatientDto(data.patient) },
    { token },
  );
  return response.appointmentId;
}

/** Cambia los datos del paciente de una cita que sigue pendiente de pago. */
export async function updateAppointmentPatient(
  token: string,
  appointmentId: string,
  patient: AppointmentPatient,
): Promise<void> {
  await api.patch(`/Appointments/${encodeURIComponent(appointmentId)}`, toPatientDto(patient), {
    token,
  });
}

/**
 * Cita del paciente por id (`/Patients/me/appointments/{id}`) con los datos guardados al reservar.
 * `null` si no existe o es de otro paciente (404); otros errores se lanzan.
 */
export async function getPatientAppointment(
  token: string,
  appointmentId: string,
): Promise<PatientAppointment | null> {
  try {
    const dto = await api.get<PatientAppointmentDto>(
      `/Patients/me/appointments/${encodeURIComponent(appointmentId)}`,
      { token, cache: "no-store" },
    );
    const deadline = dto.paymentDeadlineUtc ? Date.parse(dto.paymentDeadlineUtc) : Number.NaN;
    return {
      id: dto.id,
      // Pendiente de pago y dentro del plazo: todavía se pueden editar sus datos y pagarla.
      awaitingPayment:
        dto.status === "PendingPayment" && (Number.isNaN(deadline) || deadline > Date.now()),
      paid: dto.paymentStatus === "Captured" || dto.paymentStatus === "DisbursedToDoctor",
      price: dto.consultationPrice,
      patient: {
        firstName: dto.patientFirstName,
        lastName: dto.patientLastName,
        mobile: dto.contactPhone.replace(/^\+?51/, ""),
      },
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Monto y plazo para pagar la cita. Lanza 404/409 si no existe o ya no admite pago. */
export async function getCheckout(token: string, appointmentId: string): Promise<CheckoutInfo> {
  const dto = await api.get<CheckoutDto>(
    `/appointments/${encodeURIComponent(appointmentId)}/payment/checkout`,
    { token, cache: "no-store" },
  );
  return {
    paymentId: dto.appointmentPaymentId,
    total: { amount: dto.amount, currency: dto.currency },
    expiresAt: dto.checkoutExpiresAt,
  };
}

/** Tarjetas guardadas del paciente, la predeterminada primero. */
export async function getSavedCards(token: string): Promise<SavedCard[]> {
  const cards = await api.get<SavedCardDto[]>("/payment-methods", { token, cache: "no-store" });
  return cards
    .map((card) => ({
      id: card.id,
      brand: card.brand,
      last4: card.last4,
      type: card.cardType === "Debit" ? ("debit" as const) : ("credit" as const),
      alias: card.alias,
      isDefault: card.isDefault,
    }))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}
