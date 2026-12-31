import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BookingHeader, BookingSummary, PaymentPanel, ReservationTimer } from "@/features/booking";
import { getCheckout, getSavedCards } from "@/features/booking/server";
import { getBookingDoctor, getBookingLocation } from "@/features/doctors/server";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { tryApi } from "@/shared/lib/api";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";
import { ButtonLink } from "@/shared/ui/Button";

export const metadata: Metadata = {
  title: "Completa el pago — Calidoc",
  robots: { index: false, follow: false },
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * Paso 2 de la reserva (Penpot 12 y 13): la cita ya está reservada (`?cita=`) y espera el pago dentro
 * del plazo. Muestra el tiempo restante, los medios de pago con las tarjetas guardadas y el resumen.
 */
export default async function PagoPage({
  params,
  searchParams,
}: PageProps<"/agendar/[doctorId]/pago">) {
  const { doctorId } = await params;
  const query = await searchParams;
  const locationId = first(query.sede);
  const slotIso = first(query.horario);
  const appointmentId = first(query.cita);
  if (!locationId || !slotIso || !appointmentId) notFound();

  const detailsQuery = new URLSearchParams({
    sede: locationId,
    horario: slotIso,
    cita: appointmentId,
  });
  const detailsHref = `${routes.booking}/${encodeURIComponent(doctorId)}?${detailsQuery}`;

  // Sin sesión se vuelve a los datos del paciente, que muestran el acceso.
  const tokens = await getSessionTokens();
  if (!tokens) redirect(detailsHref);

  const [doctor, location, checkout, cards] = await Promise.all([
    getBookingDoctor(doctorId),
    getBookingLocation(doctorId, locationId).catch(() => null),
    tryApi(getCheckout(tokens.accessToken, appointmentId)),
    getSavedCards(tokens.accessToken).catch(() => []),
  ]);
  if (!doctor || !location) notFound();
  if (!checkout.ok && checkout.error.status === 401) redirect(detailsHref);

  const summary = (
    <BookingSummary doctor={doctor} location={location} slotIso={slotIso} withProtection />
  );

  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <BookingHeader current={2} />
      <main id="contenido" className="flex-1 py-10 sm:py-12">
        <Container>
          <div className="mx-auto max-w-[70rem]">
            <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-[1.875rem]">
              <div>
                <h1 className="text-[1.75rem] sm:text-[1.875rem]">Completa el pago</h1>
                <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
                  Elige cómo pagar tu consulta de forma segura.
                </p>
              </div>
              {checkout.ok && <ReservationTimer expiresAt={checkout.data.expiresAt} />}
            </div>

            <div className="mt-8">
              {checkout.ok ? (
                <PaymentPanel
                  appointmentId={appointmentId}
                  paymentId={checkout.data.paymentId}
                  email={tokens.user.email}
                  confirmationHref={`${routes.booking}/${encodeURIComponent(doctorId)}/confirmacion?${detailsQuery}`}
                  cards={cards}
                  total={checkout.data.total}
                  summary={summary}
                  backHref={detailsHref}
                  laterHref={routes.myAppointments}
                />
              ) : (
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-[1.875rem]">
                  <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:px-8 sm:py-7.5">
                    <h2 className="text-2xl font-semibold">Esta reserva ya no admite pago</h2>
                    <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
                      El plazo para pagar terminó o la cita ya fue pagada. Revisa tus citas o elige
                      un nuevo horario.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <ButtonLink href={routes.specialists} size="lg" shape="control">
                        Elegir otro horario
                      </ButtonLink>
                      {/* <a>: /mis-citas pide un código de traspaso al portal en cada visita. */}
                      <a
                        href={routes.myAppointments}
                        className="inline-flex h-12 items-center rounded-control border border-neutral-300 bg-white px-5 text-[0.9375rem] font-medium text-neutral-900 hover:bg-neutral-50"
                      >
                        Ir a mis citas
                      </a>
                    </div>
                  </section>
                  <div className="flex flex-col gap-4">{summary}</div>
                </div>
              )}
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
