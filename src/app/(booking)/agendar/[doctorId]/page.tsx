import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PatientAccessFlow, safeRedirectPath } from "@/features/auth";
import {
  BookingHeader,
  BookingSummary,
  PatientDetailsForm,
  PaymentProtectedNote,
} from "@/features/booking";
import { getPatientProfile } from "@/features/booking/server";
import { getBookingDoctor, getBookingLocation, isSlotAvailable } from "@/features/doctors/server";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { auth } from "@/shared/lib/auth";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";
import { ButtonLink } from "@/shared/ui/Button";

export const metadata: Metadata = {
  title: "Completa tu reserva — Calidoc",
  robots: { index: false, follow: false },
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * Paso 1 de la reserva (Penpot 06–09): `?sede=` y `?horario=` vienen del modal de agenda. Sin sesión
 * se muestra el acceso por código al correo; con sesión, los datos del paciente.
 */
export default async function AgendarPage({
  params,
  searchParams,
}: PageProps<"/agendar/[doctorId]">) {
  const { doctorId } = await params;
  const query = await searchParams;
  const locationId = first(query.sede);
  const slotIso = first(query.horario);
  const backHref = safeRedirectPath(query.volver, routes.doctors);
  if (!locationId || !slotIso) notFound();

  const [doctor, location, session] = await Promise.all([
    getBookingDoctor(doctorId),
    getBookingLocation(doctorId, locationId).catch(() => null),
    auth(),
  ]);
  if (!doctor || !location) notFound();
  const available = await isSlotAvailable(doctorId, locationId, slotIso).catch(() => false);

  const user = session?.error ? undefined : session?.user;
  const tokens = user ? await getSessionTokens() : null;
  const profile = tokens ? await getPatientProfile(tokens.accessToken) : null;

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
                <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:px-8 sm:py-7.5">
                  {!available ? (
                    <div>
                      <h2 className="text-2xl font-semibold">Este horario ya no está disponible</h2>
                      <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
                        Otro paciente lo reservó o ya pasó. Elige otro horario para continuar.
                      </p>
                      <ButtonLink href={backHref} size="lg" shape="control" className="mt-6">
                        Elegir otro horario
                      </ButtonLink>
                    </div>
                  ) : user ? (
                    <PatientDetailsForm
                      account={{
                        name: `${profile?.firstName ?? user.firstName} ${profile?.lastName ?? user.lastName}`,
                        email: profile?.email ?? user.email,
                      }}
                      initial={{
                        nombres: profile?.firstName ?? user.firstName,
                        apellidos: profile?.lastName ?? user.lastName,
                        celular: profile?.mobile ?? "",
                      }}
                    />
                  ) : (
                    <PatientAccessFlow />
                  )}
                </section>
                <Link
                  href={backHref}
                  className="inline-flex items-center gap-1 self-start text-[0.9375rem] font-medium text-primary-500 hover:text-primary-400 hover:underline"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  Volver a la selección de horario
                </Link>
              </div>

              <div className="flex flex-col gap-4">
                <BookingSummary doctor={doctor} location={location} slotIso={slotIso} />
                <PaymentProtectedNote />
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
