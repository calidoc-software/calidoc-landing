import type { Metadata } from "next";
import { InvalidResetLink, ResetPasswordFlow } from "@/features/auth";

export const metadata: Metadata = {
  title: "Crea una nueva contraseña — Calidoc",
  robots: { index: false },
  // El token va en la URL: que no viaje en el Referer hacia otros orígenes.
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/restablecer-contrasena">) {
  const { token } = await searchParams;

  if (typeof token !== "string" || !token) return <InvalidResetLink />;
  return <ResetPasswordFlow token={token} />;
}
