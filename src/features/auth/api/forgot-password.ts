import "server-only";
import { api } from "@/shared/lib/api";
import type { PasswordResetSource } from "../schemas/password-reset.schema";

/** Pide a calidoc-api que envíe el enlace de recuperación. Responde igual exista o no la cuenta. */
export async function forgotPassword(email: string, source: PasswordResetSource): Promise<void> {
  await api.post<unknown>("/Auth/forgot-password", { email }, { query: { source } });
}
