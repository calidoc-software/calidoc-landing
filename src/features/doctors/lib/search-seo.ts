import { routes } from "@/shared/config/routes";
import { site } from "@/shared/config/site";
import { absoluteUrl, breadcrumbList, type JsonLdNode } from "@/shared/lib/seo";
import { DEFAULT_DEPARTMENT_SLUG, type DoctorSearchQuery, doctorSearchHref } from "./doctor-search";

type PopularitySpecialty = { slug: string; isPopular: boolean };

/*
 * SEO de la búsqueda. Solo depende del path (especialidad y departamento): la página es estática y
 * no lee la query, así que `?modalidad=…`, `?genero=…`, etc. comparten título, canonical e indexación
 * con su ruta.
 */

const ROOT_TITLE = "Especialistas médicos en Perú | Calidoc";
const ROOT_DESCRIPTION =
  "Encuentra al especialista que necesitas. Compara precios, elige tu horario y reserva tu cita de forma fácil y segura.";

/** "Especialistas en Cardiología en Lima | Calidoc"; sin departamento se omite "en Lima". */
export function searchSeoTitle({ specialty, city }: DoctorSearchQuery): string {
  if (!specialty) return city ? `Especialistas médicos en ${city.name} | Calidoc` : ROOT_TITLE;
  return `Especialistas en ${specialty.name}${city ? ` en ${city.name}` : ""} | Calidoc`;
}

export function searchSeoDescription({ specialty, city }: DoctorSearchQuery): string {
  if (!specialty) return ROOT_DESCRIPTION;
  return `Encuentra al especialista en ${specialty.name} que necesitas${city ? ` en ${city.name}` : ""}. Compara precios, elige tu horario y reserva tu cita de forma fácil y segura.`;
}

/** Ruta canónica: solo el path, sin filtros de query (`/especialistas/cardiologia/lima`). */
export function searchCanonicalPath({ specialty, city }: DoctorSearchQuery): string {
  return doctorSearchHref({ specialty: specialty?.slug ?? "", department: city?.slug ?? "" });
}

/**
 * Búsquedas que se pre-generan en el build, se indexan y van al sitemap: la raíz y cada
 * especialidad popular, sola y en Lima. Una sola lista para que esas tres cosas no se desalineen.
 * La raíz es `[]` (no se omite): `generateStaticParams` necesita la clave `filtros` en cada entrada.
 */
export function popularSearchSegments(specialties: PopularitySpecialty[]): string[][] {
  return [
    [],
    ...specialties
      .filter((specialty) => specialty.isPopular)
      .flatMap(({ slug }) => [[slug], [slug, DEFAULT_DEPARTMENT_SLUG]]),
  ];
}

/** Se indexan solo las búsquedas populares; el resto queda `noindex, follow` (evita páginas pobres). */
export function isIndexableSearch(
  search: DoctorSearchQuery,
  specialties: PopularitySpecialty[],
): boolean {
  const path = searchCanonicalPath(search);
  return popularSearchSegments(specialties).some(
    (segments) => doctorSearchHref({ specialty: segments[0], department: segments[1] }) === path,
  );
}

/** JSON-LD: migas de pan y la página médica, con la especialidad como tema. */
export function searchStructuredData(search: DoctorSearchQuery): JsonLdNode[] {
  const { specialty, city } = search;
  const path = searchCanonicalPath(search);
  const crumbs: { name: string; path: string }[] = [
    { name: "Inicio", path: routes.home },
    { name: "Especialistas", path: routes.specialists },
  ];
  if (specialty) {
    crumbs.push({ name: specialty.name, path: doctorSearchHref({ specialty: specialty.slug }) });
    if (city) crumbs.push({ name: city.name, path });
  }

  return [
    breadcrumbList(crumbs),
    {
      "@type": "MedicalWebPage",
      name: searchSeoTitle(search),
      description: searchSeoDescription(search),
      url: absoluteUrl(path),
      inLanguage: site.language,
      ...(specialty ? { about: { "@type": "MedicalSpecialty", name: specialty.name } } : {}),
    },
  ];
}
