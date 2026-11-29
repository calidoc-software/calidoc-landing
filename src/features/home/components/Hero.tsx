import Image from "next/image";
import type { ReactNode } from "react";
import { Container } from "@/shared/layout/Container";
import { HeroFloatingCards } from "./HeroFloatingCards";

export function Hero({ search }: { search: ReactNode }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative -mt-[4.5625rem] flex flex-col overflow-hidden lg:min-h-[90svh] bg-neutral-50 lg:-mt-[5.5625rem]"
    >
      <Container className="relative z-10 flex flex-1 flex-col pt-28 lg:min-h-160 lg:pt-32">
        <div className="relative z-20 mx-auto w-full max-w-3xl">{search}</div>

        <div className="relative z-10 pt-12 sm:pt-16 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pt-8 lg:pb-20">
          <h1
            id="hero-title"
            className="animate-rise max-w-3xl text-4xl font-bold sm:text-6xl lg:max-w-2xl lg:text-6xl"
          >
            Encuentra al{" "}
            <span className="box-decoration-clone bg-linear-to-r from-tertiary-700 to-tertiary-500 bg-clip-text text-transparent">
              especialista ideal
            </span>
            , estés donde estés.
          </h1>
          <p className="animate-rise mt-8 max-w-xl text-lg leading-7 text-neutral-700 sm:text-xl sm:leading-8 lg:max-w-md [animation-delay:140ms]">
            Agenda consultas virtuales o presenciales con profesionales de salud de confianza, de
            forma sencilla y rápida.
          </p>
        </div>
      </Container>

      <div className="relative mt-6 aspect-[1376/768] [mask-image:linear-gradient(to_bottom,transparent,black_18%)] lg:absolute lg:right-0 lg:bottom-0 lg:mt-0 lg:w-[min(72%,1280px)] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent_10%,black_40%),linear-gradient(to_bottom,transparent,black_12%)]">
        <Image
          src="/images/hero-familia-3.webp"
          alt="Madre e hija sonriendo y saludando por videollamada a una médica en la pantalla de un laptop"
          fill
          priority
          sizes="(min-width: 1024px) min(72vw, 1280px), 100vw"
          className="animate-discover object-cover saturate-[0.92] contrast-[0.97]"
        />
        <div aria-hidden className="absolute inset-0 bg-white/15" />
      </div>

      <HeroFloatingCards />
    </section>
  );
}
