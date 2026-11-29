import Image from "next/image";
import { Container } from "@/shared/layout/Container";
import { Reveal } from "@/shared/ui/Reveal";

/** El bloque tarda REVEAL_MS en aparecer; luego cada número se activa cada STEP_MS. */
const REVEAL_MS = 700;
const STEP_MS = 500;

const steps = [
  {
    title: "Busca tu especialista",
    description: "Elige la especialidad y modalidad.",
    image: { src: "/images/steps/buscar-marca.webp", width: 356, height: 145 },
  },
  {
    title: "Compara y elige",
    description: "Revisa profesionales, precios y horarios.",
    image: { src: "/images/steps/horario-marca.webp", width: 316, height: 307 },
  },
  {
    title: "Reserva tu cita",
    description: "Confirma tus datos y realiza el pago.",
    image: { src: "/images/steps/pago-marca.webp", width: 339, height: 248 },
  },
  {
    title: "Recibe tu atención",
    description: "Conéctate o acude al consultorio.",
    image: { src: "/images/steps/atencion-marca.webp", width: 382, height: 267 },
  },
];

const delay = (ms: number) => ({ transitionDelay: `${ms}ms` });

/** Mitad de línea gris punteada entre dos números; solo visible en escritorio. */
const dashedLine =
  "absolute top-1/2 hidden w-1/2 border-t border-dashed border-neutral-300 lg:block";

export function HowItWorks() {
  const last = steps.length - 1;

  return (
    <section
      id="como-funciona"
      aria-labelledby="how-title"
      className="scroll-mt-24 bg-white py-20 lg:py-28"
    >
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="how-title" className="text-3xl sm:text-4xl">
            Cómo funciona
          </h2>
          <p className="mt-4 text-lg text-neutral-700">
            Tu próxima consulta, en cuatro sencillos pasos.
          </p>
        </Reveal>

        <Reveal className="group mt-14 lg:mt-20">
          <ol className="grid gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ title, description, image }, index) => {
              const activeAt = REVEAL_MS + index * STEP_MS;
              return (
                <li key={title} className="px-4 text-center">
                  <div
                    aria-hidden
                    className="mx-auto flex size-36 items-center justify-center rounded-full bg-tertiary-50"
                  >
                    <Image
                      src={image.src}
                      alt=""
                      width={image.width}
                      height={image.height}
                      className="h-auto max-h-20 w-auto max-w-[62%]"
                    />
                  </div>

                  <div className="relative -mx-4 mt-6 flex justify-center">
                    {index > 0 && <span aria-hidden className={`${dashedLine} left-0`} />}
                    {index < last && <span aria-hidden className={`${dashedLine} right-0`} />}
                    <span className="relative z-10 flex size-9 items-center justify-center">
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-tertiary-400 opacity-0 group-data-visible:animate-pulse-once"
                        style={{ animationDelay: `${activeAt}ms` }}
                      />
                      <span
                        className="relative flex size-9 items-center justify-center rounded-full bg-neutral-100 text-sm font-bold text-neutral-500 transition-colors duration-500 group-data-visible:bg-tertiary-100 group-data-visible:text-tertiary-800"
                        style={delay(activeAt)}
                      >
                        {index + 1}
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg">{title}</h3>
                  <p className="mx-auto mt-2 max-w-[16rem] text-neutral-700">{description}</p>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </Container>
    </section>
  );
}
