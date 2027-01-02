import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { type DirectorySpecialty, SpecialtiesDirectory } from "./SpecialtiesDirectory";

/** Página "Todas las especialidades": migas de pan, título y el listado con buscador. */
export function AllSpecialties({ specialties }: { specialties: DirectorySpecialty[] }) {
  return (
    <Container className="py-8 lg:py-10">
      {/* Ancho del diseño (1184 px): más angosto que el resto del sitio para que el listado se lea mejor. */}
      <div className="mx-auto max-w-[74rem]">
        <nav aria-label="Ruta de navegación">
          <ol className="flex items-center gap-2 text-sm">
            <li>
              <Link
                href={routes.home}
                className="text-neutral-500 transition-colors duration-200 hover:text-primary-600"
              >
                Inicio
              </Link>
            </li>
            <li aria-hidden className="text-neutral-500">
              <ChevronRight size={16} />
            </li>
            <li aria-current="page" className="text-neutral-900">
              Especialidades
            </li>
          </ol>
        </nav>

        <div className="mt-8">
          <SpecialtiesDirectory
            specialties={specialties}
            heading={
              <>
                <h1 className="text-3xl sm:text-4xl">Todas las especialidades</h1>
                <p className="mt-3 text-lg text-neutral-500">
                  Elige una especialidad para ver profesionales y horarios disponibles.
                </p>
              </>
            }
          />
        </div>
      </div>
    </Container>
  );
}
