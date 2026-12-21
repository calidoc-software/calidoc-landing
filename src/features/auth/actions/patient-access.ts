"use server";

import { ClientErrorCode, tryApi } from "@/shared/lib/api";
import type { ApiErrorData } from "@/shared/lib/api/api-error";
import { sealSession, signIn } from "@/shared/lib/auth";
import { registerPatientWithOtp, sendPatientOtp, verifyPatientOtp } from "../api/patient-otp";
import { AuthErrorCode } from "../error-codes";
import { clearPendingAccess, readPendingAccess, savePendingAccess } from "../lib/pending-access";
import {
  type AccessCodeInput,
  type AccessEmailInput,
  accessCodeSchema,
  accessEmailSchema,
  type CompleteAccountField,
  type CompleteAccountInput,
  completeAccountSchema,
} from "../schemas/patient-access.schema";

// Acceso del paciente con código al correo (sin contraseña): pedir código → verificarlo → si la
// cuenta no existe, completar datos. Los tokens de calidoc-api quedan en la cookie cifrada de
// Auth.js y el emailToken en una cookie httpOnly: ninguno llega al navegador.

const NETWORK_CODES: string[] = [ClientErrorCode.Network, ClientErrorCode.Timeout];
const NETWORK_MESSAGE =
  "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";

function isNetwork(error: ApiErrorData) {
  return NETWORK_CODES.includes(error.code);
}

export type RequestCodeResult =
  | { ok: true; email: string; resendAfterSeconds: number }
  | { ok: false; message: string; field?: boolean };

/** Envía el código de acceso al correo. */
export async function requestAccessCode(input: AccessEmailInput): Promise<RequestCodeResult> {
  const parsed = accessEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revisa tu correo.",
      field: true,
    };
  }
  const email = parsed.data.correo;
  const sent = await tryApi(sendPatientOtp(email));
  if (sent.ok) return { ok: true, email, resendAfterSeconds: sent.data };

  const { error } = sent;
  if (isNetwork(error)) return { ok: false, message: NETWORK_MESSAGE };
  if (error.code === AuthErrorCode.PatientOtpCooldown) {
    return {
      ok: false,
      message: "Ya te enviamos un código. Espera unos segundos para pedir otro.",
    };
  }
  if (Object.keys(error.fieldErrors).some((key) => key.toLowerCase() === "email")) {
    return {
      ok: false,
      message: "Revisa tu correo: debe tener el formato nombre@dominio.com.",
      field: true,
    };
  }
  return { ok: false, message: "No pudimos enviar el código. Inténtalo de nuevo en unos minutos." };
}

export type VerifyCodeResult =
  | { ok: true; next: "signed-in" | "complete-account" }
  | {
      ok: false;
      message: string;
      /** Error del código (se pinta bajo las casillas). */
      field?: boolean;
      /** El código ya no sirve: hay que pedir otro. */
      expired?: boolean;
    };

const CODE_ERRORS: Record<string, { message: string; expired?: boolean }> = {
  [AuthErrorCode.OtpCodeIncorrect]: {
    message: "El código es incorrecto. Revísalo e inténtalo de nuevo.",
  },
  [AuthErrorCode.OtpExpiredOrNotRequested]: {
    message: "El código expiró. Pide uno nuevo.",
    expired: true,
  },
  [AuthErrorCode.OtpAttemptsExceeded]: {
    message: "Demasiados intentos. Pide un nuevo código.",
    expired: true,
  },
};

const ACCOUNT_ERRORS: Record<string, string> = {
  [AuthErrorCode.PatientOtpNotAPatient]:
    "Este correo pertenece a una cuenta de profesional. Usa otro correo para agendar como paciente.",
  [AuthErrorCode.AccountNotActive]: "Tu cuenta no está activa. Escríbenos para ayudarte.",
  [AuthErrorCode.AccountLocked]:
    "Tu cuenta está bloqueada temporalmente por varios intentos fallidos. Inténtalo más tarde.",
};

/**
 * Verifica el código. Si el correo ya tiene cuenta deja la sesión iniciada; si no, guarda el
 * emailToken y pide completar los datos.
 */
export async function verifyAccessCode(input: AccessCodeInput): Promise<VerifyCodeResult> {
  const parsed = accessCodeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revisa el código.",
      field: true,
    };
  }
  const { correo, codigo } = parsed.data;
  const verified = await tryApi(verifyPatientOtp(correo, codigo));
  if (!verified.ok) {
    const { error } = verified;
    if (isNetwork(error)) return { ok: false, message: NETWORK_MESSAGE };
    const codeError = CODE_ERRORS[error.code];
    if (codeError) return { ok: false, field: true, ...codeError };
    return {
      ok: false,
      message: ACCOUNT_ERRORS[error.code] ?? "No pudimos verificar el código. Inténtalo de nuevo.",
    };
  }

  if (verified.data.kind === "new-account") {
    await savePendingAccess({ email: correo, emailToken: verified.data.emailToken });
    return { ok: true, next: "complete-account" };
  }
  await clearPendingAccess();
  await signIn("sesion", { session: await sealSession(verified.data.session), redirect: false });
  return { ok: true, next: "signed-in" };
}

export type CompleteAccountResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      fieldErrors?: Partial<Record<CompleteAccountField, string>>;
      /** El correo verificado venció (o ya tiene cuenta): hay que volver a empezar. */
      restart?: boolean;
    };

/** Crea la cuenta del correo verificado con sus datos y deja la sesión iniciada. */
export async function completeAccount(input: CompleteAccountInput): Promise<CompleteAccountResult> {
  const parsed = completeAccountSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<CompleteAccountField, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as CompleteAccountField;
      fieldErrors[field] ??= issue.message;
    }
    return { ok: false, message: "Revisa los datos del formulario.", fieldErrors };
  }

  const pending = await readPendingAccess();
  if (!pending) {
    return {
      ok: false,
      message: "Tu verificación venció. Vuelve a ingresar tu correo para recibir un nuevo código.",
      restart: true,
    };
  }

  const registered = await tryApi(
    registerPatientWithOtp(
      {
        firstName: parsed.data.nombres,
        lastName: parsed.data.apellidos,
        phoneNumber: `+51${parsed.data.celular}`,
      },
      pending.email,
      pending.emailToken,
    ),
  );
  if (!registered.ok) {
    const { error } = registered;
    if (isNetwork(error)) return { ok: false, message: NETWORK_MESSAGE };
    if (error.code === AuthErrorCode.EmailTokenInvalid) {
      await clearPendingAccess();
      return {
        ok: false,
        message:
          "Tu verificación venció. Vuelve a ingresar tu correo para recibir un nuevo código.",
        restart: true,
      };
    }
    if (error.status === 409) {
      await clearPendingAccess();
      return {
        ok: false,
        message:
          "Este correo ya tiene una cuenta. Vuelve a ingresar tu correo para iniciar sesión.",
        restart: true,
      };
    }
    if (Object.keys(error.fieldErrors).some((key) => key.toLowerCase() === "phonenumber")) {
      return {
        ok: false,
        message: "Revisa los datos del formulario.",
        fieldErrors: { celular: "Revisa tu celular." },
      };
    }
    return { ok: false, message: "No pudimos crear tu cuenta. Inténtalo de nuevo." };
  }

  await clearPendingAccess();
  await signIn("sesion", { session: await sealSession(registered.data), redirect: false });
  return { ok: true };
}
