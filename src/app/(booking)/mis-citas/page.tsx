import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createPortalHandoffCode, portalCallbackUrl } from "@/features/auth/server";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { tryApi } from "@/shared/lib/api";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";

export const metadata: Metadata = {
  title: "Mis citas — Calidoc",
  robots: { index: false, follow: false },
};

const loginHref = `${routes.login}?callbackUrl=${encodeURIComponent(routes.myAppointments)}`;

/**
 * "Mis citas" vive en el portal (otra app). Esta ruta pide un código de traspaso con la sesión del
 * usuario y lo envía al portal, que lo canjea por su propia sesión. Sin sesión, va al login y vuelve.
 * Los enlaces a esta ruta no se prefetchean: cada visita genera un código.
 */
export default async function MisCitasPage() {
  const session = await getSessionTokens();
  if (!session) redirect(loginHref);

  const result = await tryApi(createPortalHandoffCode(session.accessToken));
  if (result.ok) redirect(portalCallbackUrl(result.data));
  // Token vencido o sesión revocada: se vuelve a iniciar sesión.
  if (result.error.status === 401) redirect(loginHref);

  return (
    <main id="contenido" className="flex flex-1 items-center py-16">
      <Container>
        <div className="mx-auto max-w-lg text-center">
          <h1 className="text-2xl">No pudimos abrir tus citas</h1>
          <p className="mt-2 text-[0.9375rem] text-neutral-500">
            Hubo un problema al conectar con tu cuenta. Inténtalo de nuevo en unos segundos.
          </p>
          {/* <a> y no <Link>: sin prefetch, cada intento pide un código nuevo. */}
          <a
            href={routes.myAppointments}
            className="mt-6 inline-flex h-11 items-center rounded-control bg-primary-500 px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-primary-400 active:bg-primary-600"
          >
            Intentar de nuevo
          </a>
        </div>
      </Container>
    </main>
  );
}
