import type { Metadata } from "next";
import { ForgotPasswordFlow } from "@/features/auth";

export const metadata: Metadata = {
  title: "Recupera tu contraseña — Calidoc",
  description: "Te enviamos un enlace a tu correo para crear una nueva contraseña.",
  robots: { index: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<"/recuperar-contrasena">) {
  // `source` indica la app que pidió el cambio (landing o portal); la action lo normaliza.
  const { source } = await searchParams;

  return <ForgotPasswordFlow source={typeof source === "string" ? source : ""} />;
}
