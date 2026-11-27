import Image from "next/image";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";

const REVEAL_MS = 700;
const STEP_MS = 500;

const steps = [
  {
    title: "Busca tu especialista",
    description: "Elige especialidad y modalidad.",
    image: { src: "/images/steps/buscar.webp", width: 356, height: 145 },
  },
  {
    title: "Elige tu horario",
    description: "Compara médicos, tarifas y disponibilidad.",
    image: { src: "/images/steps/horario.webp", width: 316, height: 307 },
  },
  {
    title: "Reserva y paga",
    description: "Confirma tus datos y paga de forma segura.",
    image: { src: "/images/steps/pago.webp", width: 339, height: 248 },
  },
  {
    title: "Atiéndete",
    description: "Recibe tu enlace (virtual) o la dirección (presencial).",
    image: { src: "/images/steps/atencion.webp", width: 382, height: 267 },
  },
];

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="how-title"
      className="scroll-mt-24 bg-white py-20 lg:py-28"
    >
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600">
            Así de simple
          </p>
          <h2 id="how-title" className="mt-4 text-3xl sm:text-4xl">
            Cómo funciona
          </h2>
          <p className="mt-4 text-lg text-neutral-700">
            De la búsqueda a tu consulta en cuatro pasos.
          </p>
        </Reveal>

        <Reveal className="group mt-12 lg:mt-16">
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ title, description, image }, index) => {
              const activeAt = `${REVEAL_MS + index * STEP_MS}ms`;
              return (
                <li key={title}>
                  <div
                    className="h-full rounded-2xl border border-neutral-200 bg-white p-6 shadow-card transition-colors duration-500 group-data-visible:border-primary-200"
                    style={{ transitionDelay: activeAt }}
                  >
                    <span className="relative flex size-10 items-center justify-center">
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-primary-400 opacity-0 group-data-visible:animate-pulse-once"
                        style={{ animationDelay: activeAt }}
                      />
                      <span
                        className="relative flex size-10 items-center justify-center rounded-full bg-neutral-100 text-base font-bold text-neutral-500 transition-colors duration-500 group-data-visible:bg-primary-100 group-data-visible:text-primary-700"
                        style={{ transitionDelay: activeAt }}
                      >
                        {index + 1}
                      </span>
                    </span>

                    <div aria-hidden className="flex h-28 items-center justify-center">
                      <Image
                        src={image.src}
                        alt=""
                        width={image.width}
                        height={image.height}
                        className="h-auto max-h-24 w-auto max-w-[58%]"
                      />
                    </div>

                    <h3 className="mt-4 text-lg">{title}</h3>
                    <p className="mt-2 text-neutral-700">{description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </Container>
    </section>
  );
}
