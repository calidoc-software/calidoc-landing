import { Container } from "@/shared/layout/Container";

/** Error al abrir el portal (la API no entregó el código de traspaso), con opción de reintentar. */
export function PortalHandoffError({ retryHref }: { retryHref: string }) {
  return (
    <main id="contenido" className="flex flex-1 items-center py-16">
      <Container>
        <div className="mx-auto max-w-lg text-center">
          <h1 className="text-2xl">No pudimos abrir tu portal</h1>
          <p className="mt-2 text-[0.9375rem] text-neutral-500">
            Hubo un problema al conectar con tu cuenta. Inténtalo de nuevo en unos segundos.
          </p>
          {/* <a> y no <Link>: sin prefetch, cada intento pide un código nuevo. */}
          <a
            href={retryHref}
            className="mt-6 inline-flex h-11 items-center rounded-control bg-primary-500 px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-primary-400 active:bg-primary-600"
          >
            Intentar de nuevo
          </a>
        </div>
      </Container>
    </main>
  );
}
