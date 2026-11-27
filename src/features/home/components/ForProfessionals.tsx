import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";
import { AgendaPreview } from "./AgendaPreview";

export function ForProfessionals({ href = routes.register }: { href?: string }) {
  return (
    <section
      id="profesionales"
      aria-labelledby="professionals-title"
      className="scroll-mt-24 bg-white pb-20 lg:pb-28"
    >
      <Container>
        <Reveal className="grid items-center gap-12 overflow-hidden rounded-2xl bg-linear-to-br from-primary-900 via-primary-800 to-primary-500 px-6 py-14 sm:px-12 lg:grid-cols-2 lg:gap-16 lg:px-16 lg:py-20">
          <div>
            <p className="text-sm font-semibold tracking-widest text-primary-200 uppercase">
              Para profesionales de la salud
            </p>
            <h2
              id="professionals-title"
              className="mt-4 text-3xl text-white sm:text-4xl lg:text-5xl"
            >
              Tu agenda se llena mientras tú atiendes
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-8 text-primary-100">
              Los pacientes que buscan tu especialidad reservan y pagan en línea. Tú solo te
              conectas.
            </p>
            <Link
              href={href}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-base font-semibold text-primary-800 transition-colors hover:bg-primary-50"
            >
              Únete como especialista
              <ArrowRight size={18} aria-hidden />
            </Link>
          </div>

          <AgendaPreview />
        </Reveal>
      </Container>
    </section>
  );
}
