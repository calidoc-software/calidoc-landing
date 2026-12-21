"use server";

import { ClientErrorCode, tryApi } from "@/shared/lib/api";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";
import { scheduleAppointment, updateAppointmentPatient } from "../api/appointments";
import { BookingErrorCode } from "../error-codes";
import {
  type PatientDetailsField,
  type PatientDetailsInput,
  patientDetailsSchema,
} from "../schemas/patient-details.schema";

export type SavePatientDetailsResult =
  | { ok: true; appointmentId: string }
  | {
      ok: false;
      message?: string;
      fieldErrors?: Partial<Record<PatientDetailsField, string>>;
      /** El horario ya no se puede reservar (tomado, pasado o fuera de horario). */
      slotUnavailable?: boolean;
      /** La reserva ya no admite cambios (venció o se pagó). */
      expired?: boolean;
      /** No hay sesión válida: hay que volver a ingresar. */
      signedOut?: boolean;
    };

type SaveInput = PatientDetailsInput & {
  locationId: string;
  slotIso: string;
  /** Si viene, la cita ya existe y solo se actualizan los datos del paciente. */
  appointmentId?: string;
};

const NETWORK_CODES: string[] = [ClientErrorCode.Network, ClientErrorCode.Timeout];

// Campos de calidoc-api → campos del formulario, para pintar sus errores de validación.
const API_FIELDS: Record<string, PatientDetailsField> = {
  patientfirstname: "nombres",
  patientlastname: "apellidos",
  contactphone: "celular",
};

/**
 * "Continuar al pago": la primera vez reserva el horario (crea la cita y su pago pendiente); si el
 * paciente volvió desde el pago, solo actualiza los datos de esa misma cita.
 */
export async function savePatientDetails(input: SaveInput): Promise<SavePatientDetailsResult> {
  const parsed = patientDetailsSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<PatientDetailsField, string>> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[issue.path[0] as PatientDetailsField] ??= issue.message;
    }
    return { ok: false, fieldErrors };
  }

  const session = await getSessionTokens();
  if (!session)
    return { ok: false, signedOut: true, message: "Tu sesión expiró. Vuelve a ingresar." };

  const patient = {
    firstName: parsed.data.nombres,
    lastName: parsed.data.apellidos,
    mobile: parsed.data.celular,
  };
  const { appointmentId } = input;
  const result = await tryApi(
    appointmentId
      ? updateAppointmentPatient(session.accessToken, appointmentId, patient).then(
          () => appointmentId,
        )
      : scheduleAppointment(session.accessToken, {
          locationId: input.locationId,
          slotIso: input.slotIso,
          patient,
        }),
  );
  if (result.ok) return { ok: true, appointmentId: result.data };

  const { code, status, fieldErrors } = result.error;
  if (NETWORK_CODES.includes(code)) {
    return {
      ok: false,
      message: "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
    };
  }
  if (status === 401) {
    return { ok: false, signedOut: true, message: "Tu sesión expiró. Vuelve a ingresar." };
  }
  if (appointmentId && (status === 404 || status === 409)) {
    return {
      ok: false,
      expired: true,
      message: "Tu reserva venció o ya no admite cambios. Elige un horario para reservar de nuevo.",
    };
  }
  if (
    !appointmentId &&
    (code === BookingErrorCode.SlotUnavailable || status === 409 || status === 422)
  ) {
    return {
      ok: false,
      slotUnavailable: true,
      message: "Este horario ya no está disponible. Elige otro para continuar.",
    };
  }
  if (fieldErrors) {
    const mapped: Partial<Record<PatientDetailsField, string>> = {};
    for (const [key, messages] of Object.entries(fieldErrors)) {
      const field = API_FIELDS[key.toLowerCase()];
      if (field && messages[0]) mapped[field] = messages[0];
    }
    if (Object.keys(mapped).length > 0) return { ok: false, fieldErrors: mapped };
  }
  return { ok: false, message: "No pudimos guardar tu reserva. Inténtalo de nuevo." };
}
