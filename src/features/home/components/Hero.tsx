import Image from "next/image";
import type { ReactNode } from "react";
import { Container } from "@/shared/layout/Container";
import { HeroFloatingCards } from "./HeroFloatingCards";

export function Hero({ search }: { search: ReactNode }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative z-20 -mt-[4.5625rem] flex flex-col overflow-x-clip lg:min-h-[90svh] bg-neutral-50 lg:-mt-[5.5625rem]"
    >
      <Container className="relative z-10 flex flex-1 flex-col pt-28 lg:min-h-160 lg:pt-32">
        <div className="relative z-10 pt-6 sm:pt-10 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pt-0 lg:pb-20">
          <h1
            id="hero-title"
            className="animate-rise max-w-[36.25rem] text-4xl font-semibold sm:text-[3.25rem] lg:text-[3.5rem]"
          >
            Encuentra a tu <br className="hidden sm:inline" />
            <span className="box-decoration-clone bg-linear-to-r from-[#0098e0] via-tertiary-600 to-secondary-500 bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
              especialista ideal
            </span>
            .
          </h1>
          <p className="animate-rise mt-6 max-w-[36.25rem] text-lg leading-7 text-neutral-700 [animation-delay:140ms]">
            Cuidar de ti y de quienes más quieres es más sencillo. Encuentra al profesional adecuado
            y reserva tu cita presencial o virtual en pocos pasos.
          </p>
          <div className="relative z-20 mt-10 w-full max-w-[40rem]">{search}</div>
        </div>
      </Container>

      <div className="relative mt-6 aspect-[1376/768] [mask-image:linear-gradient(to_bottom,transparent,black_18%)] lg:absolute lg:right-0 lg:bottom-0 lg:mt-0 lg:w-[min(72%,1280px)] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent_10%,black_40%),linear-gradient(to_bottom,transparent,black_12%)]">
        <Image
          src="/images/hero-familia-4.webp"
          alt="Madre e hija sonriendo y saludando por videollamada a una médica en la pantalla de un laptop"
          fill
          priority
          sizes="(min-width: 1024px) min(72vw, 1280px), 100vw"
          className="animate-discover object-cover"
        />
      </div>

      <HeroFloatingCards />
    </section>
  );
}
