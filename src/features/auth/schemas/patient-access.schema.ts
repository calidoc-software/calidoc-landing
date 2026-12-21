import { z } from "zod";
import { OTP_LENGTH } from "./otp.schema";

const PERSON_NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;

const personName = (required: string, label: string) =>
  z
    .string()
    .trim()
    .min(1, required)
    .min(2, `${label} deben tener al menos 2 letras.`)
    .max(80, `${label} no pueden superar los 80 caracteres.`)
    .regex(PERSON_NAME, "Usa solo letras, espacios, guiones o apóstrofes.");

export const accessEmailSchema = z.object({
  correo: z
    .string()
    .trim()
    .min(1, "Ingresa tu correo electrónico.")
    .max(254, "El correo es demasiado largo.")
    .pipe(z.email({ error: "Revisa tu correo: debe tener el formato nombre@dominio.com." })),
});

export const accessCodeSchema = accessEmailSchema.extend({
  codigo: z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), "Ingresa los 6 dígitos del código."),
});

/** Celular peruano: 9 dígitos que empiezan con 9 (el +51 lo pone el formulario). */
export const PERU_MOBILE = /^9\d{8}$/;

export const completeAccountSchema = z.object({
  nombres: personName("Ingresa tus nombres.", "Tus nombres"),
  apellidos: personName("Ingresa tus apellidos.", "Tus apellidos"),
  celular: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .pipe(
      z
        .string()
        .min(1, "Ingresa tu celular.")
        .regex(PERU_MOBILE, "Ingresa un celular de 9 dígitos que empiece con 9."),
    ),
});

export type AccessEmailInput = z.infer<typeof accessEmailSchema>;
export type AccessCodeInput = z.infer<typeof accessCodeSchema>;
export type CompleteAccountInput = z.input<typeof completeAccountSchema>;
export type CompleteAccountField = keyof CompleteAccountInput;
