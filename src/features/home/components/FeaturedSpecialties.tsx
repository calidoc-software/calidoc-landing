import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { DEFAULT_DEPARTMENT_SLUG, doctorSearchHref } from "@/features/doctors";
import { type Specialty, SpecialtyIcon } from "@/features/specialties";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";

type PopularSpecialty = Pick<Specialty, "slug" | "name">;

// Abre la búsqueda en Lima; el paciente cambia el departamento desde los filtros.
function SpecialtyCard({ specialty: { slug, name } }: { specialty: PopularSpecialty }) {
  return (
    <Link
      href={doctorSearchHref({ specialty: slug, department: DEFAULT_DEPARTMENT_SLUG })}
      className="group flex h-full flex-col items-center justify-center gap-3 rounded-xl border border-neutral-200 bg-white px-3 py-5 text-center transition-[border-color,box-shadow] duration-200 hover:border-neutral-300 hover:shadow-soft sm:flex-row sm:justify-start sm:gap-3 sm:px-4.5 sm:py-6 sm:text-left"
    >
      <SpecialtyIcon slug={slug} />
      <span className="text-[0.9375rem] font-medium leading-snug text-neutral-900 sm:flex-1">
        {name}
      </span>
      <ChevronRight
        aria-hidden
        size={18}
        className="hidden shrink-0 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 sm:block"
      />
    </Link>
  );
}

/** Especialidades populares (`isPopular` de calidoc-api) y el enlace al listado completo. */
export function FeaturedSpecialties({ specialties }: { specialties: PopularSpecialty[] }) {
  return (
    <section
      id="especialidades"
      aria-labelledby="specialties-title"
      className="scroll-mt-24 bg-neutral-50 py-16 lg:py-20"
    >
      <Container>
        <Reveal>
          <h2 id="specialties-title" className="text-center text-3xl sm:text-4xl">
            Especialidades populares
          </h2>
        </Reveal>

        {specialties.length > 0 && (
          <Reveal className="mx-auto mt-10 max-w-[78rem] lg:mt-12">
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {specialties.map((specialty) => (
                <li key={specialty.slug}>
                  <SpecialtyCard specialty={specialty} />
                </li>
              ))}
            </ul>
          </Reveal>
        )}

        <div className="mt-10 flex justify-center">
          <Link
            href={routes.specialties}
            className="group inline-flex items-center gap-2 font-semibold text-primary-500 transition-colors duration-200 hover:text-primary-400 active:text-primary-600"
          >
            Ver todas las especialidades
            <ArrowRight
              aria-hidden
              size={20}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </Container>
    </section>
  );
}
