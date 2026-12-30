import { Container } from "@/shared/layout/Container";
import { HowItWorksShowcase } from "./HowItWorksShowcase";

const steps = [
  { title: "Busca tu especialista", description: "Elige la especialidad y modalidad." },
  { title: "Compara y elige", description: "Revisa profesionales, precios y horarios." },
  { title: "Reserva tu cita", description: "Confirma tus datos y realiza el pago." },
  { title: "Recibe tu atención", description: "Conéctate o acude al consultorio." },
];

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="how-title"
      className="scroll-mt-24 bg-white py-20 lg:py-28"
    >
      <Container>
        <HowItWorksShowcase steps={steps}>
          <p className="mb-4 text-sm font-semibold tracking-wide text-tertiary-700 uppercase">
            Cómo funciona
          </p>
          <h2 id="how-title" className="max-w-lg text-3xl sm:text-4xl lg:text-5xl">
            Tu próxima consulta <span className="text-tertiary-600">empieza aquí.</span>
          </h2>
          <p className="mt-5 text-lg text-neutral-700">Cuidar de tu salud ahora es más sencillo.</p>
        </HowItWorksShowcase>
      </Container>
    </section>
  );
}
