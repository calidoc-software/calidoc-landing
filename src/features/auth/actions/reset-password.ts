"use server";

import { ClientErrorCode, tryApi } from "@/shared/lib/api";
import { resetPassword as resetPasswordRequest } from "../api/reset-password";
import { AuthErrorCode } from "../error-codes";
import {
  type ResetPasswordField,
  type ResetPasswordInput,
  resetPasswordSchema,
} from "../schemas/password-reset.schema";

export type ResetPasswordResult =
  | { ok: true; redirectUrl?: string }
  | { ok: false; linkInvalid: true }
  | {
      ok: false;
      linkInvalid?: false;
      message: string;
      fieldErrors?: Partial<Record<ResetPasswordField, string>>;
    };

const NETWORK_CODES: string[] = [ClientErrorCode.Network, ClientErrorCode.Timeout];

// Enlace inválido, expirado o ya usado: los tres llevan a pedir uno nuevo.
const LINK_INVALID_CODES: string[] = [
  AuthErrorCode.ResetTokenInvalid,
  AuthErrorCode.ResetTokenExpired,
  AuthErrorCode.ResetTokenUsed,
];

export async function resetPassword(
  token: string,
  input: ResetPasswordInput,
): Promise<ResetPasswordResult> {
  if (!token) return { ok: false, linkInvalid: true };

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa los datos del formulario e inténtalo de nuevo." };
  }

  const result = await tryApi(resetPasswordRequest(token, parsed.data.contrasena));
  if (result.ok) return { ok: true, redirectUrl: result.data };

  const { code, fieldErrors } = result.error;
  if (LINK_INVALID_CODES.includes(code)) return { ok: false, linkInvalid: true };
  if (NETWORK_CODES.includes(code)) {
    return {
      ok: false,
      message: "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
    };
  }
  if (Object.keys(fieldErrors).some((key) => key.toLowerCase() === "newpassword")) {
    return {
      ok: false,
      message: "La contraseña no cumple los requisitos.",
      fieldErrors: { contrasena: "Tu contraseña no cumple todos los requisitos." },
    };
  }
  return {
    ok: false,
    message: "No pudimos actualizar tu contraseña. Inténtalo de nuevo en unos minutos.",
  };
}
