import "server-only";
import { redirect } from "next/navigation";
import { routes } from "@/shared/config/routes";
import { tryApi } from "@/shared/lib/api";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";
import { createPortalHandoffCode, type PortalPath, portalCallbackUrl } from "../api/portal-handoff";

/**
 * Lleva al usuario a `portalPath` en el portal con su sesión, vía código de traspaso. Sin sesión (o
 * con el token vencido) va al login y vuelve a `returnTo`. Solo retorna si la API falla: la página
 * muestra entonces el error con opción de reintentar.
 */
export async function redirectToPortal(portalPath: PortalPath, returnTo: string): Promise<void> {
  const loginHref = `${routes.login}?callbackUrl=${encodeURIComponent(returnTo)}`;
  const session = await getSessionTokens();
  if (!session) redirect(loginHref);

  const result = await tryApi(createPortalHandoffCode(session.accessToken));
  if (result.ok) redirect(portalCallbackUrl(result.data, portalPath));
  if (result.error.status === 401) redirect(loginHref);
}
