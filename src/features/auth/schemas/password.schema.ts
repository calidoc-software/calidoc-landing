import { z } from "zod";

export type PasswordRule = { id: string; label: string; test: (value: string) => boolean };

/**
 * Requisitos de una contraseña nueva (registro y restablecimiento). El checklist de
 * `NewPasswordField` y la validación del schema leen esta misma lista.
 */
export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: "Al menos 8 caracteres", test: (value) => value.length >= 8 },
  { id: "upper", label: "Una letra mayúscula", test: (value) => /\p{Lu}/u.test(value) },
  { id: "lower", label: "Una letra minúscula", test: (value) => /\p{Ll}/u.test(value) },
  { id: "number", label: "Un número", test: (value) => /\p{N}/u.test(value) },
  {
    id: "symbol",
    label: "Un carácter especial (!, @, #, $…)",
    test: (value) => /[^\p{L}\p{N}\s]/u.test(value),
  },
];

export const PASSWORD_MAX_LENGTH = 128;

export const newPasswordSchema = z
  .string()
  .min(1, "Crea una contraseña.")
  .max(PASSWORD_MAX_LENGTH, "La contraseña no puede superar los 128 caracteres.")
  .refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), {
    message: "Tu contraseña no cumple todos los requisitos.",
  });
