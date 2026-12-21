import type { Metadata } from "next";
import { PortalHandoffError } from "@/features/auth";
import { PortalPath, redirectToPortal } from "@/features/auth/server";
import { routes } from "@/shared/config/routes";

export const metadata: Metadata = {
  title: "Mi perfil — Calidoc",
  robots: { index: false, follow: false },
};

/** "Mi perfil" vive en el portal: se traspasa la sesión y se abre `/paciente/perfil`. */
export default async function MiPerfilPage() {
  await redirectToPortal(PortalPath.profile, routes.myProfile);
  return <PortalHandoffError retryHref={routes.myProfile} />;
}
