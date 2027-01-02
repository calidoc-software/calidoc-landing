import type { MetadataRoute } from "next";
import { doctorSearchHref, popularSearchSegments } from "@/features/doctors";
import { getPublicSpecialties } from "@/features/specialties/server";
import { routes } from "@/shared/config/routes";
import { absoluteUrl } from "@/shared/lib/seo";

// Se regenera con las especialidades (cada hora o con el webhook, tag `specialties`).
export const revalidate = 3600;

/** Solo páginas indexables: el home, las especialidades y las búsquedas populares. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const specialties = await getPublicSpecialties();
  const searches = popularSearchSegments(specialties).map(([specialty, department]) =>
    doctorSearchHref({ specialty, department }),
  );
  return [routes.home, routes.specialties, ...searches].map((path) => ({ url: absoluteUrl(path) }));
}
