import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { LoginDialogProvider } from "@/features/auth";
import {
  DoctorResults,
  isIndexableSearch,
  popularSearchSegments,
  resolveSearchPath,
  SearchFiltersProvider,
  SearchSummary,
  StaticSearchFiltersProvider,
  searchCanonicalPath,
  searchSeoDescription,
  searchSeoTitle,
  searchStructuredData,
} from "@/features/doctors";
import { getDepartments, getFirstDoctorsPage } from "@/features/doctors/server";
import { getPublicSpecialties } from "@/features/specialties/server";
import { Container } from "@/shared/layout/Container";
import { Header } from "@/shared/layout/Header";
import { JsonLd, pageMetadata } from "@/shared/lib/seo";

/*
 * Búsqueda estática (ISR). Solo el path define la página (especialidad y departamento): no se lee
 * la query, así que cada combinación es un HTML en caché.
 * - Las especialidades populares (solas y en Lima) se generan en el build; el resto, en su primera
 *   visita, y desde ahí quedan en caché.
 * - Se regeneran cada hora o al instante con el webhook `/api/revalidate` (tags `specialties`,
 *   `doctors`).
 * - Los filtros de query (modalidad, género, disponibilidad), los resúmenes y el scroll infinito
 *   van por el navegador.
 * - SEO: título, canonical e indexación salen del path; solo las populares se indexan y van al
 *   sitemap (`popularSearchSegments`).
 * - Si calidoc-api falla, el error se propaga a propósito: Next no guarda la página rota y, al
 *   revalidar, sigue sirviendo la última versión buena (y reintenta en la siguiente visita). Sin una
 *   versión previa se muestra `error.tsx`, y un build con la API caída falla.
 */
export const revalidate = 3600;

type Props = PageProps<"/especialistas/[[...filtros]]">;

// Especialidades y departamentos se piden una vez por render (metadata y página los comparten).
// Sin `catch`: con un catálogo vacío el slug no existiría y se guardaría un 404.
const loadCatalogs = cache(async () => {
  const [specialties, departments] = await Promise.all([getPublicSpecialties(), getDepartments()]);
  return { specialties, departments };
});

/** Búsqueda del path; 404 si la especialidad o el departamento no existen. */
async function loadSearch(params: Props["params"]) {
  const [{ filtros = [] }, catalogs] = await Promise.all([params, loadCatalogs()]);
  const base = resolveSearchPath(filtros, catalogs.specialties, catalogs.departments);
  if (!base) notFound();
  return { base, ...catalogs };
}

export async function generateStaticParams() {
  // La misma lista que se indexa y va al sitemap. La raíz va como `[]`: una entrada sin la clave
  // `filtros` hace que Next descarte todas las rutas, sin avisar.
  return popularSearchSegments(await getPublicSpecialties()).map((filtros) => ({ filtros }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { base, specialties } = await loadSearch(params);
  return pageMetadata({
    title: searchSeoTitle(base),
    description: searchSeoDescription(base),
    // Sin query: los filtros (`?modalidad=…`) apuntan a su ruta y no compiten entre sí en Google.
    path: searchCanonicalPath(base),
    index: isIndexableSearch(base, specialties),
  });
}

export default async function SpecialistsSearchPage({ params }: Props) {
  const { base, specialties, departments } = await loadSearch(params);
  // Sin `await`: la página sale de inmediato y el listado llega por streaming cuando responde la API.
  const firstPage = getFirstDoctorsPage(base);
  // React consume el error al renderizar el listado; esto solo evita que Node lo reporte como
  // `unhandledRejection` si la API falla antes de que React llegue a la promesa.
  firstPage.catch(() => {});
  const providerProps = {
    base,
    specialties: specialties.map(({ slug, name }) => ({ value: slug, label: name })),
    departments,
  };
  const content = (
    // Iniciar sesión abre un modal: no se pierde la búsqueda ni el horario elegido.
    <LoginDialogProvider>
      <Header search={<SearchSummary />} />
      <main id="contenido" className="flex-1">
        <Container className="py-6 lg:py-8">
          <DoctorResults firstPage={firstPage} />
        </Container>
      </main>
    </LoginDialogProvider>
  );

  return (
    <>
      <JsonLd nodes={searchStructuredData(base)} />
      {/* El HTML estático lleva el fallback (búsqueda del path, con la página 1). En el navegador se
      reemplaza por la versión que lee la query; sin filtros de query se ve exactamente igual. */}
      <Suspense
        fallback={
          <StaticSearchFiltersProvider {...providerProps}>{content}</StaticSearchFiltersProvider>
        }
      >
        <SearchFiltersProvider {...providerProps}>{content}</SearchFiltersProvider>
      </Suspense>
    </>
  );
}
