import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { LoginDialogProvider } from "@/features/auth";
import {
  DoctorResults,
  doctorSearchKey,
  doctorSearchTitle,
  parseDoctorSearch,
  SearchFiltersProvider,
  SearchSummary,
} from "@/features/doctors";
import { getDepartments } from "@/features/doctors/server";
import { getPublicSpecialties } from "@/features/specialties/server";
import { Container } from "@/shared/layout/Container";
import { Header } from "@/shared/layout/Header";

type Props = PageProps<"/especialistas/[[...filtros]]">;

// Especialidades y departamentos se piden una vez por request (metadata y página los comparten).
const loadCatalogs = cache(async () => {
  const [specialties, departments] = await Promise.all([
    getPublicSpecialties().catch((error: unknown) => {
      console.error("No se pudieron cargar las especialidades", error);
      return [];
    }),
    getDepartments().catch((error: unknown) => {
      console.error("No se pudieron cargar los departamentos", error);
      return [];
    }),
  ]);
  return { specialties, departments };
});

/** Búsqueda de la URL; si no existe es 404 y si no es la URL canónica, redirige a ella. */
async function loadSearch({ params, searchParams }: Props) {
  const [{ filtros = [] }, query, catalogs] = await Promise.all([
    params,
    searchParams,
    loadCatalogs(),
  ]);
  const parsed = parseDoctorSearch(filtros, query, catalogs.specialties, catalogs.departments);
  if (parsed.kind === "not-found") notFound();
  if (parsed.kind === "redirect") permanentRedirect(parsed.href);
  return { search: parsed.search, ...catalogs };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { search } = await loadSearch(props);
  return {
    title: `${doctorSearchTitle(search)} — Calidoc`,
    description: "Encuentra especialistas y agenda tu cita en Calidoc.",
    // El SEO de estas páginas (títulos, canonical, indexación de las populares) llega en el paso 2.
    robots: { index: false, follow: true },
  };
}

export default async function SpecialistsSearchPage(props: Props) {
  const { search, specialties, departments } = await loadSearch(props);

  return (
    <SearchFiltersProvider
      search={search}
      specialties={specialties.map(({ slug, name }) => ({ value: slug, label: name }))}
      departments={departments.map(({ slug, name }) => ({ value: slug, label: name }))}
    >
      {/* Iniciar sesión abre un modal: no se pierde la búsqueda ni el horario elegido. */}
      <LoginDialogProvider>
        <Header search={<SearchSummary />} />
        <main id="contenido" className="flex-1">
          <Container className="py-6 lg:py-8">
            <DoctorResults key={doctorSearchKey(search)} search={search} />
          </Container>
        </main>
      </LoginDialogProvider>
    </SearchFiltersProvider>
  );
}
