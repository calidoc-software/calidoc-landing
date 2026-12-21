import type { CSSProperties } from "react";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";
import { AppointmentStory } from "./AppointmentStory";

const steps = [
  { title: "Busca tu especialista", description: "Elige la especialidad y modalidad." },
  { title: "Compara y elige", description: "Revisa profesionales, precios y horarios." },
  { title: "Reserva tu cita", description: "Confirma tus datos y realiza el pago." },
  { title: "Recibe tu atención", description: "Conéctate o acude al consultorio." },
];

/** El bloque tarda ~700 ms en aparecer; luego se activa el primer paso y cada STEP_MS el siguiente. */
const START_MS = 500;
const STEP_MS = 650;
/** El trazo hacia el siguiente número arranca poco después de activarse el actual. */
const LINE_OFFSET_MS = 200;

/** Retardo de cada transición, vía `--d`. Sin JS (`scripting: none`) todo queda ya en su estado final. */
const delayVar = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="how-title"
      className="scroll-mt-24 bg-white py-20 lg:py-28"
    >
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <Reveal className="group lg:order-2">
            <p className="mb-4 text-sm font-semibold tracking-wide text-tertiary-700 uppercase">
              Cómo funciona
            </p>
            <h2 id="how-title" className="max-w-lg text-3xl sm:text-4xl lg:text-5xl">
              Tu próxima consulta <span className="text-tertiary-600">empieza aquí.</span>
            </h2>
            <p className="mt-5 text-lg text-neutral-700">
              Cuidar de tu salud ahora es más sencillo.
            </p>
            <ol className="mt-9">
              {steps.map(({ title, description }, index) => {
                const activeAt = START_MS + index * STEP_MS;
                const isLast = index === steps.length - 1;
                return (
                  <li key={title} className={`relative flex gap-5 ${isLast ? "" : "pb-9"}`}>
                    <span
                      aria-hidden
                      style={delayVar(activeAt)}
                      className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-tertiary-100 text-sm font-semibold text-tertiary-800 transition-colors duration-500 delay-(--d) motion-reduce:delay-0 [@media(scripting:enabled)]:group-[:not([data-visible])]:bg-neutral-100 [@media(scripting:enabled)]:group-[:not([data-visible])]:text-neutral-500`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    {!isLast && (
                      <span
                        aria-hidden
                        className="absolute top-12 bottom-1 left-5 w-px -translate-x-1/2 overflow-hidden bg-neutral-200"
                      >
                        <span
                          style={delayVar(activeAt + LINE_OFFSET_MS)}
                          className={`absolute inset-0 origin-top bg-tertiary-400 transition-transform duration-[450ms] ease-out-soft delay-(--d) motion-reduce:delay-0 [@media(scripting:enabled)]:group-[:not([data-visible])]:scale-y-0`}
                        />
                      </span>
                    )}

                    <div className="pt-1.5">
                      <h3 className="text-lg">{title}</h3>
                      <p className="mt-1 text-sm text-neutral-700 sm:text-base">{description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Reveal>
          <div className="lg:order-1">
            <AppointmentStory />
          </div>
        </div>
      </Container>
    </section>
  );
}
