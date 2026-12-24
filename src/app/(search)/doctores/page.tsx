import type { Metadata } from "next";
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

async function loadSearch(searchParams: PageProps<"/doctores">["searchParams"]) {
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
  return {
    search: parseDoctorSearch(await searchParams, specialties, departments),
    specialties,
    departments,
  };
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/doctores">): Promise<Metadata> {
  const { search } = await loadSearch(searchParams);
  return {
    title: `${doctorSearchTitle(search)} — Calidoc`,
    description: "Encuentra especialistas y agenda tu cita en Calidoc.",
    // Resultados por query params: las páginas indexables son las de especialidad y ciudad.
    robots: { index: false, follow: true },
  };
}

export default async function DoctorsSearchPage({ searchParams }: PageProps<"/doctores">) {
  const { search, specialties, departments } = await loadSearch(searchParams);

  return (
    <SearchFiltersProvider
      search={search}
      specialties={specialties.map(({ slug, name }) => ({ value: slug, label: name }))}
      departments={departments.map(({ code, name }) => ({ value: code, label: name }))}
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
