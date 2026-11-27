import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { routes } from "@/shared/config/routes";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";
import { AgendaPreview } from "./AgendaPreview";

const benefits = ["Tú eliges tus horarios", "Empieza gratis"];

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
            <h2 id="professionals-title" className="mt-4 text-3xl text-white sm:text-4xl">
              Más tiempo para tus pacientes, menos para gestionar tu agenda.
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-8 text-primary-100">
              Recibe nuevas reservas, organiza tus horarios y gestiona tus consultas desde un solo
              lugar.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base font-medium text-white">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2">
                  <Check size={16} strokeWidth={3} aria-hidden className="text-secondary-300" />
                  {benefit}
                </li>
              ))}
            </ul>
            <Link
              href={href}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-base font-semibold text-primary-800 transition-colors hover:bg-primary-50"
            >
              Únete como especialista
              <ArrowRight size={18} aria-hidden />
            </Link>
            <p className="mt-4 text-sm text-primary-200">
              Sin tarjeta de crédito para el plan gratuito.
            </p>
          </div>

          <AgendaPreview />
        </Reveal>
      </Container>
    </section>
  );
}
