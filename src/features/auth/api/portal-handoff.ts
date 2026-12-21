import "server-only";
import { api } from "@/shared/lib/api";
import { env } from "@/shared/lib/env";

type HandoffResponse = { code: string };

/** Rutas del portal a las que la landing puede llevar al usuario. */
export const PortalPath = {
  appointments: "/paciente/citas",
  profile: "/paciente/perfil",
} as const;

export type PortalPath = (typeof PortalPath)[keyof typeof PortalPath];

/**
 * Pide a calidoc-api un código de traspaso de sesión: de un solo uso y válido ~60 s. El portal lo
 * canjea en `/Auth/exchange` por una sesión propia, así el usuario no vuelve a iniciar sesión.
 */
export async function createPortalHandoffCode(accessToken: string): Promise<string> {
  const { code } = await api.post<HandoffResponse>("/Auth/handoff", undefined, {
    token: accessToken,
  });
  return code;
}

/**
 * URL del callback del portal: `/auth/callback#code=<código>&next=<ruta del portal>`. Va en el
 * fragmento, no en la query: el fragmento no se envía al servidor ni queda en logs ni en el
 * `Referer`. El portal, tras canjear el código, navega a `next`.
 */
export function portalCallbackUrl(code: string, next: PortalPath): string {
  const url = new URL("/auth/callback", env.NEXT_PUBLIC_PORTAL_URL);
  url.hash = new URLSearchParams({ code, next }).toString();
  return url.toString();
}
