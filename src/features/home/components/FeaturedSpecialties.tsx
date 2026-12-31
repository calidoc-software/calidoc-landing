import { ArrowRight, Stethoscope } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { doctorSearchHref } from "@/features/doctors";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";
import type { FeaturedSpecialty } from "../featured-specialties";

/** Las tarjetas abren la búsqueda en Lima; el paciente cambia el departamento desde los filtros. */
const DEFAULT_DEPARTMENT = "lima";

function SpecialtyCard({ specialty }: { specialty: FeaturedSpecialty }) {
  const { slug, name, description, imageUrl } = specialty;
  return (
    <Link
      href={doctorSearchHref({ specialty: slug, department: DEFAULT_DEPARTMENT })}
      className="group/card flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card transition-shadow duration-300 hover:shadow-raised"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-linear-to-br from-tertiary-50 to-tertiary-100">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.03]"
          />
        ) : (
          <Stethoscope
            aria-hidden
            strokeWidth={1.25}
            className="absolute inset-0 m-auto size-14 text-tertiary-500"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg">{name}</h3>
        <p className="mt-2 text-neutral-700">{description}</p>
      </div>
    </Link>
  );
}

function AllSpecialtiesCard() {
  return (
    <Link
      href={routes.specialists}
      className="group/card flex h-full min-h-56 flex-col justify-between rounded-2xl border border-primary-100 bg-primary-50 p-6 transition-colors duration-300 hover:bg-primary-100"
    >
      <div>
        <h3 className="text-xl text-primary-800">Ver todas las especialidades</h3>
        <p className="mt-2 text-primary-800/80">
          Explora el listado completo y encuentra al profesional que necesitas.
        </p>
      </div>
      <span className="mt-8 inline-flex size-11 items-center justify-center rounded-full bg-primary-500 text-white transition-transform duration-300 group-hover/card:translate-x-1">
        <ArrowRight aria-hidden size={20} />
      </span>
    </Link>
  );
}

export function FeaturedSpecialties({ specialties }: { specialties: FeaturedSpecialty[] }) {
  return (
    <section
      id="especialidades"
      aria-labelledby="specialties-title"
      className="scroll-mt-24 bg-neutral-50 py-20 lg:py-28"
    >
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="specialties-title" className="text-3xl sm:text-4xl">
            Especialidades
          </h2>
          <p className="mt-4 text-lg text-neutral-700">
            Encuentra atención en las áreas de salud más consultadas.
          </p>
        </Reveal>

        <Reveal className="mt-12 lg:mt-16">
          <ul className="grid gap-5 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
            {specialties.slice(0, 3).map((specialty) => (
              <li key={specialty.slug}>
                <SpecialtyCard specialty={specialty} />
              </li>
            ))}
            <li>
              <AllSpecialtiesCard />
            </li>
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
