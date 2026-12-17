"use server";

import { ClientErrorCode, tryApi } from "@/shared/lib/api";
import { forgotPassword } from "../api/forgot-password";
import { AuthErrorCode } from "../error-codes";
import {
  type ForgotPasswordInput,
  forgotPasswordSchema,
  parsePasswordResetSource,
} from "../schemas/password-reset.schema";

export type RequestPasswordResetResult =
  | { ok: true }
  | { ok: false; message: string; fieldError?: string };

const NETWORK_CODES: string[] = [ClientErrorCode.Network, ClientErrorCode.Timeout];

/**
 * Envía el enlace de recuperación al correo. calidoc-api responde lo mismo exista o no la cuenta,
 * así que un `ok` no confirma que el correo esté registrado.
 */
export async function requestPasswordReset(
  input: ForgotPasswordInput,
  source: string,
): Promise<RequestPasswordResetResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa tu correo e inténtalo de nuevo." };
  }

  const result = await tryApi(forgotPassword(parsed.data.correo, parsePasswordResetSource(source)));
  if (result.ok) return { ok: true };

  const { code, fieldErrors } = result.error;
  if (NETWORK_CODES.includes(code)) {
    return {
      ok: false,
      message: "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
    };
  }
  if (code === AuthErrorCode.ResetLimitReached) {
    return {
      ok: false,
      message: "Pediste demasiados enlaces seguidos. Espera unos minutos e inténtalo de nuevo.",
    };
  }
  if (Object.keys(fieldErrors).some((key) => key.toLowerCase() === "email")) {
    return {
      ok: false,
      message: "No pudimos enviar el enlace a ese correo.",
      fieldError: "Revisa tu correo: debe tener el formato nombre@dominio.com.",
    };
  }
  return { ok: false, message: "No pudimos enviar el enlace. Inténtalo de nuevo en unos minutos." };
}
