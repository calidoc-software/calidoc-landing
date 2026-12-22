import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingHeader, BookingSummary, ConfirmationBadge, formatTotal } from "@/features/booking";
import { getPatientAppointment } from "@/features/booking/server";
import { getBookingDoctor, getBookingLocation } from "@/features/doctors/server";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { tryApi } from "@/shared/lib/api";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";

export const metadata: Metadata = {
  title: "Cita confirmada — Calidoc",
  robots: { index: false, follow: false },
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * Paso 3 de la reserva (Penpot 16): el pago se capturó y la cita quedó confirmada. Se comprueba con
 * la API; si la cita aún no está pagada se vuelve al pago.
 */
export default async function ConfirmacionPage({
  params,
  searchParams,
}: PageProps<"/agendar/[doctorId]/confirmacion">) {
  const { doctorId } = await params;
  const query = await searchParams;
  const locationId = first(query.sede);
  const slotIso = first(query.horario);
  const appointmentId = first(query.cita);
  if (!locationId || !slotIso || !appointmentId) notFound();

  const stepQuery = new URLSearchParams({
    sede: locationId,
    horario: slotIso,
    cita: appointmentId,
  });
  const paymentHref = `${routes.booking}/${encodeURIComponent(doctorId)}/pago?${stepQuery}`;

  const tokens = await getSessionTokens();
  if (!tokens) redirect(`${routes.login}?callbackUrl=${encodeURIComponent(routes.myAppointments)}`);

  const [doctor, location, appointment] = await Promise.all([
    getBookingDoctor(doctorId),
    getBookingLocation(doctorId, locationId).catch(() => null),
    tryApi(getPatientAppointment(tokens.accessToken, appointmentId)),
  ]);
  if (!doctor || !location) notFound();
  if (!appointment.ok || !appointment.data) notFound();
  if (!appointment.data.paid) redirect(paymentHref);

  const total = appointment.data.price;

  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <BookingHeader current={3} />
      <main id="contenido" className="flex-1 py-10 sm:py-12">
        <Container>
          <div className="mx-auto max-w-[70rem]">
            <h1 className="text-[1.75rem] sm:text-[1.875rem]">Confirmación de reserva</h1>
            <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
              Tu pago fue aprobado y tu cita quedó agendada.
            </p>

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-[1.875rem]">
              <section className="flex flex-col items-center rounded-xl border border-neutral-200 bg-white px-6 pt-6 pb-10 text-center sm:px-17">
                <ConfirmationBadge />
                <h2 className="text-[1.75rem] font-semibold text-neutral-900">
                  ¡Tu cita está confirmada!
                </h2>
                <p className="mt-2 text-base font-medium text-neutral-500">
                  Gracias por confiar en Calidoc.
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  Te enviaremos los detalles de tu cita a tu correo electrónico.
                </p>

                <div className="mt-7 flex w-full items-baseline justify-between gap-4 border-y border-neutral-200 py-6">
                  <span className="text-sm text-neutral-500">Total pagado</span>
                  <span className="text-2xl font-semibold text-neutral-900">
                    {formatTotal(total)}
                  </span>
                </div>

                <h3 className="mt-7 text-lg font-semibold text-neutral-900">
                  Gestiona tu cita desde Calidoc
                </h3>
                <p className="mt-1.5 text-sm text-neutral-500">
                  Consulta los detalles y realiza el seguimiento desde tu portal.
                </p>
                {/* <a> y no <Link>: /mis-citas pide un código de traspaso al portal en cada visita. */}
                <a
                  href={routes.myAppointments}
                  className="mt-6 inline-flex h-12 w-full max-w-72 items-center justify-center gap-2 rounded-control bg-primary-500 px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-primary-400 active:bg-primary-600"
                >
                  Ir a mis citas
                  <ArrowRight aria-hidden="true" className="size-4" />
                </a>
                <Link
                  href={routes.home}
                  className="mt-4 text-[0.9375rem] font-medium text-primary-500 transition-colors hover:text-primary-400 hover:underline active:text-primary-600"
                >
                  Volver al inicio
                </Link>
              </section>

              <BookingSummary
                doctor={doctor}
                location={location}
                slotIso={slotIso}
                withProtection
                paid={total}
              />
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
