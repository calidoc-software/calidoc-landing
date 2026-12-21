import "server-only";
import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies } from "next/headers";
import { z } from "zod";
import { serverEnv } from "@/shared/lib/env.server";

const COOKIE_NAME = "calidoc_acceso";
// Igual a la vida del emailToken en calidoc-api.
const TTL_SECONDS = 30 * 60;

// Llave propia de este uso del secreto (la cookie de registro y el sello de sesión usan otras).
const key = createHash("sha256").update(`patient-access:${serverEnv.AUTH_SECRET}`).digest();

const pendingAccessSchema = z.object({ email: z.string(), emailToken: z.string() });

export type PendingAccess = z.infer<typeof pendingAccessSchema>;

/**
 * Guarda cifrado (JWE, cookie httpOnly) el emailToken de un correo verificado sin cuenta: así no
 * llega al navegador y el registro usa el correo que se verificó, no el que mande el cliente.
 */
export async function savePendingAccess(data: PendingAccess) {
  const token = await new EncryptJWT({ ...data })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .encrypt(key);

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

/** El correo verificado pendiente de crear cuenta, o `null` si no hay, venció o fue alterado. */
export async function readPendingAccess(): Promise<PendingAccess | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, key);
    const parsed = pendingAccessSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearPendingAccess() {
  (await cookies()).delete({ name: COOKIE_NAME, path: "/" });
}
