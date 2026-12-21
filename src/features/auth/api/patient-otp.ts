import "server-only";
import { api } from "@/shared/lib/api";
import type { SessionPayload } from "@/shared/lib/auth/session";
import { loginResponseSchema, toSessionPayload } from "../mappers/login-response.mapper";

// Acceso del paciente sin contraseña (calidoc-api `/Patients/otp/*`): un código al correo inicia
// sesión si la cuenta existe; si no, entrega un emailToken para crearla con `register-with-otp`.

/** Envía el código. Devuelve los segundos que hay que esperar para pedir otro. */
export async function sendPatientOtp(email: string): Promise<number> {
  const response = await api.post<{ resendAfterSeconds: number | string }>("/Patients/otp/send", {
    email,
  });
  return Number(response.resendAfterSeconds) || 0;
}

export type PatientOtpResult =
  | { kind: "session"; session: SessionPayload }
  | { kind: "new-account"; emailToken: string };

type VerifyPatientOtpDto = {
  isNewAccount: boolean;
  emailToken: string | null;
  session: unknown;
};

export async function verifyPatientOtp(email: string, code: string): Promise<PatientOtpResult> {
  const response = await api.post<VerifyPatientOtpDto>("/Patients/otp/verify", { email, code });
  if (response.isNewAccount) {
    if (!response.emailToken) throw new Error("calidoc-api no devolvió el emailToken.");
    return { kind: "new-account", emailToken: response.emailToken };
  }
  return {
    kind: "session",
    session: toSessionPayload(loginResponseSchema.parse(response.session)),
  };
}

export type PatientAccountData = {
  firstName: string;
  lastName: string;
  /** Con prefijo de país: `+51987654321`. */
  phoneNumber: string;
};

export async function registerPatientWithOtp(
  data: PatientAccountData,
  email: string,
  emailToken: string,
): Promise<SessionPayload> {
  const response = await api.post<unknown>("/Patients/register-with-otp", {
    ...data,
    email,
    emailToken,
  });
  return toSessionPayload(loginResponseSchema.parse(response));
}
