import "server-only";
import { z } from "zod";
import { api } from "@/shared/lib/api";

const resetPasswordResponseSchema = z.object({
  redirectUrl: z.string().optional(),
});

/**
 * Define la nueva contraseña con el token del enlace. Devuelve la URL de login de la app desde la
 * que se pidió el cambio (landing o portal), o `undefined` si la API no manda una válida.
 */
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<string | undefined> {
  const response = await api.post<unknown>("/Auth/reset-password", { token, newPassword });
  const parsed = resetPasswordResponseSchema.safeParse(response);
  return parsed.success ? toHttpUrl(parsed.data.redirectUrl) : undefined;
}

function toHttpUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
