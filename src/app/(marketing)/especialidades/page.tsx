import { DEFAULT_DEPARTMENT_SLUG, doctorSearchHref } from "@/features/doctors";
import { AllSpecialties } from "@/features/specialties";
import { getPublicSpecialties } from "@/features/specialties/server";
import { routes } from "@/shared/config/routes";
import { breadcrumbList, JsonLd, pageMetadata } from "@/shared/lib/seo";

/*
 * Estática (ISR): se regenera cada hora o con el webhook (tag `specialties`). Sin `catch`, igual que
 * la búsqueda: si calidoc-api falla, Next sigue sirviendo la última versión buena en vez de guardar
 * una página sin especialidades.
 */
export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Especialidades médicas | Calidoc",
  description:
    "Elige una especialidad para ver profesionales y horarios disponibles. Compara precios y reserva tu cita de forma fácil y segura.",
  path: routes.specialties,
});

export default async function SpecialtiesPage() {
  const specialties = await getPublicSpecialties();
  const items = specialties
    .toSorted((a, b) => a.name.localeCompare(b.name, "es"))
    .map(({ slug, name, shortConcept }) => ({
      slug,
      name,
      description: shortConcept,
      // Igual que las tarjetas del inicio: la búsqueda abre en Lima y el paciente lo cambia ahí.
      href: doctorSearchHref({ specialty: slug, department: DEFAULT_DEPARTMENT_SLUG }),
    }));

  return (
    <>
      <JsonLd
        nodes={[
          breadcrumbList([
            { name: "Inicio", path: routes.home },
            { name: "Especialidades", path: routes.specialties },
          ]),
        ]}
      />
      <AllSpecialties specialties={items} />
    </>
  );
}
