import type { MetadataRoute } from "next";
import { routes } from "@/shared/config/routes";
import { absoluteUrl } from "@/shared/lib/seo";

/** Rutas sin valor en buscadores: cuenta del paciente, reserva, auth y la API. */
const PRIVATE_PATHS = [
  "/api/",
  routes.booking,
  routes.myAppointments,
  routes.myProfile,
  routes.login,
  routes.register,
  routes.forgotPassword,
  routes.resetPassword,
  "/verificar",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
