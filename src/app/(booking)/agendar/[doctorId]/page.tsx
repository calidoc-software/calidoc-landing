import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PatientAccessFlow, safeRedirectPath } from "@/features/auth";
import { BookingHeader, BookingSummary, PatientDetailsForm } from "@/features/booking";
import { getPatientAppointment, getPatientProfile } from "@/features/booking/server";
import { getBookingDoctor, getBookingLocation, isSlotAvailable } from "@/features/doctors/server";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { tryApi } from "@/shared/lib/api";
import { auth } from "@/shared/lib/auth";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";
import { ButtonLink } from "@/shared/ui/Button";

export const metadata: Metadata = {
  title: "Completa tu reserva — Calidoc",
  robots: { index: false, follow: false },
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function Unavailable({ title, text, href }: { title: string; text: string; href: string }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="mt-1.5 text-[0.9375rem] text-neutral-500">{text}</p>
      <ButtonLink href={href} size="lg" shape="control" className="mt-6">
        Elegir otro horario
      </ButtonLink>
    </div>
  );
}

/**
 * Paso 1 de la reserva (Penpot 06–09): `?sede=` y `?horario=` vienen del modal de agenda. Sin sesión
 * se muestra el acceso por código al correo; con sesión, los datos del paciente. Con `?cita=` el
 * paciente volvió desde el pago: la cita ya existe, solo se editan sus datos y no se puede volver a
 * la selección de horario.
 */
export default async function AgendarPage({
  params,
  searchParams,
}: PageProps<"/agendar/[doctorId]">) {
  const { doctorId } = await params;
  const query = await searchParams;
  const locationId = first(query.sede);
  const slotIso = first(query.horario);
  const appointmentId = first(query.cita);
  const backHref = safeRedirectPath(query.volver, routes.specialists);
  if (!locationId || !slotIso) notFound();

  const [doctor, location, session] = await Promise.all([
    getBookingDoctor(doctorId),
    getBookingLocation(doctorId, locationId).catch(() => null),
    auth(),
  ]);
  if (!doctor || !location) notFound();

  const user = session?.error ? undefined : session?.user;
  const tokens = user ? await getSessionTokens() : null;
  const [profile, appointmentResult, slotAvailable] = await Promise.all([
    tokens ? getPatientProfile(tokens.accessToken) : null,
    // La cita por id: si sigue pendiente de pago y los datos guardados al reservar.
    tokens && appointmentId
      ? tryApi(getPatientAppointment(tokens.accessToken, appointmentId))
      : null,
    // La cita reservada ocupa el horario: con `cita` no se vuelve a comprobar la disponibilidad.
    appointmentId ? true : isSlotAvailable(doctorId, locationId, slotIso).catch(() => false),
  ]);

  // Si la consulta falla por otro motivo (red, 5xx) no se da la reserva por vencida: el formulario
  // usa los datos del perfil y, si de verdad venció, el PATCH al guardar lo informa.
  if (appointmentResult && !appointmentResult.ok) {
    console.error("[agendar] No se pudo leer la cita", appointmentResult.error);
  }
  const appointment = appointmentResult?.ok ? appointmentResult.data : undefined;
  const expired = appointment === null || appointment?.awaitingPayment === false;
  const slotsHref = appointmentId ? routes.specialists : backHref;

  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <BookingHeader current={1} />
      <main id="contenido" className="flex-1 py-10 sm:py-12">
        <Container>
          {/* Ancho del contenido en Penpot: 1120 px (formulario 690 + 30 + resumen 400). */}
          <div className="mx-auto max-w-[70rem]">
            <h1 className="text-[1.75rem] sm:text-[1.875rem]">Completa tu reserva</h1>
            <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
              Confirma los datos del paciente para continuar al pago.
            </p>

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-[1.875rem]">
              <div className="flex flex-col gap-6">
                <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:px-8 sm:py-7.5">
                  {!slotAvailable ? (
                    <Unavailable
                      title="Este horario ya no está disponible"
                      text="Otro paciente lo reservó o ya pasó. Elige otro horario para continuar."
                      href={backHref}
                    />
                  ) : expired ? (
                    <Unavailable
                      title="Tu reserva venció"
                      text="El plazo para pagar terminó y el horario se liberó. Elige un horario para reservar de nuevo."
                      href={routes.specialists}
                    />
                  ) : user ? (
                    <PatientDetailsForm
                      account={{
                        firstName: profile?.firstName ?? user.firstName,
                        lastName: profile?.lastName ?? user.lastName,
                        email: profile?.email ?? user.email,
                        profilePhotoUrl: profile?.photoUrl ?? user.profilePhotoUrl,
                      }}
                      initial={{
                        nombres:
                          appointment?.patient.firstName ?? profile?.firstName ?? user.firstName,
                        apellidos:
                          appointment?.patient.lastName ?? profile?.lastName ?? user.lastName,
                        celular: appointment?.patient.mobile ?? profile?.mobile ?? "",
                      }}
                      booking={{ doctorId, locationId, slotIso, appointmentId }}
                      slotsHref={slotsHref}
                    />
                  ) : (
                    <PatientAccessFlow />
                  )}
                </section>
                {/* Con la cita reservada ya no se vuelve a elegir horario: solo se editan los datos. */}
                {!appointmentId && (
                  <Link
                    href={backHref}
                    className="inline-flex items-center gap-1 self-start text-[0.9375rem] font-medium text-primary-500 hover:text-primary-400 hover:underline"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    Volver a la selección de horario
                  </Link>
                )}
              </div>

              <div className="flex flex-col gap-4">
                <BookingSummary
                  doctor={doctor}
                  location={location}
                  slotIso={slotIso}
                  withProtection
                />
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
