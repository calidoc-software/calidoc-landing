import "server-only";
import { api } from "@/shared/lib/api";
import { env } from "@/shared/lib/env";

type HandoffResponse = { code: string };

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
 * URL del callback del portal con el código. Va en el fragmento (`#code=`), no en la query: el
 * fragmento no se envía al servidor ni queda en logs ni en el `Referer`.
 */
export function portalCallbackUrl(code: string): string {
  const url = new URL("/auth/callback", env.NEXT_PUBLIC_PORTAL_URL);
  url.hash = `code=${encodeURIComponent(code)}`;
  return url.toString();
}
