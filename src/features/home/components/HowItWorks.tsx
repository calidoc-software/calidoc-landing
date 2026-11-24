import { Check, CreditCard, MapPin, Stethoscope, Video } from "lucide-react";
import type { ReactNode } from "react";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";

const chip =
  "inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900";
const CARD_STAGGER_MS = 220;
const CARD_FADE_MS = 900;
const CHECK_STEP_MS = 500;

const bar = "h-2.5 rounded-full bg-neutral-200";

function SearchPreview() {
  return (
    <div className="flex items-center gap-3 rounded-full border border-neutral-200 bg-white py-2 pr-2 pl-4 text-sm font-semibold text-neutral-900 shadow-card">
      <Stethoscope size={16} className="text-primary-500" />
      Cardiología
      <span className="rounded-full bg-primary-500 px-3 py-1 text-xs text-white">Virtual</span>
    </div>
  );
}

function SchedulePreview() {
  return (
    <div className="w-full max-w-60 space-y-2">
      {["4:30", "5:00"].map((time) => (
        <div
          key={time}
          className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-2 shadow-card"
        >
          <span className="size-8 shrink-0 rounded-full bg-tertiary-100" />
          <span className={`${bar} flex-1`} />
          <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-600">
            {time}
          </span>
        </div>
      ))}
    </div>
  );
}

function PayPreview() {
  return (
    <div className="w-full max-w-60 space-y-3 rounded-lg border border-neutral-200 bg-white p-3 shadow-card">
      <span className={`${bar} block w-2/3`} />
      <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700">
        <CreditCard size={14} className="text-neutral-500" />
        •••• 4242
      </div>
      <div className="rounded-md bg-primary-500 py-2 text-center text-xs font-semibold text-white">
        Pagar
      </div>
    </div>
  );
}

function AttendPreview() {
  return (
    <div className="flex items-center gap-3 text-xs text-neutral-500">
      <span className={chip}>
        <Video size={14} className="text-primary-500" />
        Enlace virtual
      </span>
      o
      <span className={chip}>
        <MapPin size={14} className="text-accent-600" />
        Dirección
      </span>
    </div>
  );
}

const steps: { title: string; description: string; preview: ReactNode }[] = [
  {
    title: "Busca tu especialista",
    description: "Elige especialidad y modalidad.",
    preview: <SearchPreview />,
  },
  {
    title: "Elige tu horario",
    description: "Compara médicos, tarifas y disponibilidad.",
    preview: <SchedulePreview />,
  },
  {
    title: "Reserva y paga",
    description: "Confirma tus datos y paga de forma segura.",
    preview: <PayPreview />,
  },
  {
    title: "Atiéndete",
    description: "Recibe tu enlace (virtual) o la dirección (presencial).",
    preview: <AttendPreview />,
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="bg-white py-20 lg:py-28">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="how-title" className="text-3xl sm:text-4xl">
            Cómo funciona
          </h2>
          <p className="mt-4 text-lg text-neutral-700">
            De la búsqueda a tu consulta en cuatro pasos.
          </p>
        </Reveal>

        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {steps.map(({ title, description, preview }, index) => (
            <li key={title}>
              <Reveal
                delay={index * CARD_STAGGER_MS}
                className="group h-full overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card"
              >
                <div
                  aria-hidden
                  className="flex h-44 items-center justify-center bg-neutral-50 px-4"
                >
                  {preview}
                </div>
                <div className="border-t border-neutral-200 p-5">
                  <p
                    className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold tracking-widest text-neutral-500 uppercase transition-colors duration-500 group-data-visible:bg-secondary-100 group-data-visible:text-secondary-700"
                    style={{
                      transitionDelay: `${steps.length * CARD_STAGGER_MS + CARD_FADE_MS + index * CHECK_STEP_MS}ms`,
                    }}
                  >
                    <Check
                      aria-hidden
                      size={14}
                      strokeWidth={3}
                      className="w-0 -translate-x-1 opacity-0 transition-all duration-500 group-data-visible:mr-1.5 group-data-visible:w-3.5 group-data-visible:translate-x-0 group-data-visible:opacity-100"
                      style={{
                        transitionDelay: `${steps.length * CARD_STAGGER_MS + CARD_FADE_MS + index * CHECK_STEP_MS}ms`,
                      }}
                    />
                    Paso {index + 1}
                  </p>
                  <h3 className="mt-2 text-lg">{title}</h3>
                  <p className="mt-2 text-neutral-700">{description}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
