import { z } from "zod";
import { newPasswordSchema } from "./password.schema";

export const forgotPasswordSchema = z.object({
  correo: z
    .string()
    .trim()
    .min(1, "Ingresa tu correo electrónico.")
    .max(254, "El correo es demasiado largo.")
    .pipe(z.email({ error: "Revisa tu correo: debe tener el formato nombre@dominio.com." })),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordFieldsSchema = z.object({
  contrasena: newPasswordSchema,
  confirmacion: z.string().min(1, "Repite tu contraseña."),
});

export const resetPasswordSchema = resetPasswordFieldsSchema.refine(
  (data) => data.contrasena === data.confirmacion,
  { path: ["confirmacion"], message: "Las contraseñas no coinciden." },
);

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordField = keyof ResetPasswordInput;

/**
 * App desde la que se pidió el cambio (`?source=` de /recuperar-contrasena). calidoc-api la usa
 * para devolver al usuario al login de esa app al terminar. Cualquier otro valor cae a `Landing`.
 */
export const PasswordResetSource = { Landing: "Landing", Portal: "Portal" } as const;
export type PasswordResetSource = (typeof PasswordResetSource)[keyof typeof PasswordResetSource];

export function parsePasswordResetSource(value: unknown): PasswordResetSource {
  return typeof value === "string" && value.toLowerCase() === "portal"
    ? PasswordResetSource.Portal
    : PasswordResetSource.Landing;
}
