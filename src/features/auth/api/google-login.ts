import "server-only";
import { api } from "@/shared/lib/api";
import type { SessionPayload } from "@/shared/lib/auth/session";
import { loginResponseSchema, toSessionPayload } from "../mappers/login-response.mapper";

export async function loginWithGoogleToken(idToken: string): Promise<SessionPayload> {
  const response = await api.post<unknown>("/Auth/google-login", { googleIdToken: idToken });
  return toSessionPayload(loginResponseSchema.parse(response));
}

/** `UserType` de calidoc-api (entero): este repo solo registra pacientes. */
const PATIENT_USER_TYPE = 1;

/** Crea la cuenta de paciente con los datos de Google y devuelve la sesión iniciada. */
export async function registerWithGoogleToken(idToken: string): Promise<SessionPayload> {
  const response = await api.post<unknown>("/Auth/google-register", {
    googleIdToken: idToken,
    userType: PATIENT_USER_TYPE,
  });
  return toSessionPayload(loginResponseSchema.parse(response));
}
