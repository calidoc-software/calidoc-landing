import type { Metadata } from "next";
import { PortalHandoffError } from "@/features/auth";
import { PortalPath, redirectToPortal } from "@/features/auth/server";
import { routes } from "@/shared/config/routes";

export const metadata: Metadata = {
  title: "Mis citas — Calidoc",
  robots: { index: false, follow: false },
};

/** "Mis citas" vive en el portal: se traspasa la sesión y se abre `/paciente/citas`. */
export default async function MisCitasPage() {
  await redirectToPortal(PortalPath.appointments, routes.myAppointments);
  return <PortalHandoffError retryHref={routes.myAppointments} />;
}
