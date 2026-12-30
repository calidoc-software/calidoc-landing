"use client";

import {
  CalendarDays,
  Check,
  CircleCheck,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react";
import Image from "next/image";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { Reveal } from "@/shared/ui/Reveal";
import styles from "./HowItWorksShowcase.module.css";

export type HowItWorksStep = { title: string; description: string };

/**
 * - static: sin JS, sin IntersectionObserver o con movimiento reducido → paso final, sin animar.
 * - playing: avanza un paso cada STEP_MS mientras la escena está en el viewport (antes de entrar
 *   espera en el paso -1, sin ninguna escena).
 * - done: llegó a la confirmación o el paciente eligió un paso; ya no avanza solo.
 */
type Mode = "static" | "playing" | "done";

/** Pausa antes del primer paso (al entrar al viewport o al repetir). */
const START_MS = 400;
/** Tiempo en cada paso: alcanza para leerlo y ver la microanimación de su escena. */
const STEP_MS = 3000;
/** Al volver a elegir el paso activo, su escena se oculta este tiempo para reproducirse de nuevo. */
const REPLAY_MS = 60;

/** Retardo de cada pieza dentro de su escena, vía `--d`. */
const at = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function SearchScene() {
  return (
    <>
      <span
        className={cn(
          styles.item,
          "flex size-10 items-center justify-center rounded-xl bg-tertiary-50 text-tertiary-700",
        )}
      >
        <Search className="size-[1.125rem]" strokeWidth={1.8} />
      </span>
      <p className={cn(styles.item, "mt-4 text-[1.0625rem] font-semibold")} style={at(80)}>
        Encuentra tu especialista
      </p>
      <div
        className={cn(
          styles.item,
          "mt-4 flex h-11 items-center gap-2.5 rounded-control border border-tertiary-200 px-3.5",
        )}
        style={at(160)}
      >
        <Search className="size-4 text-tertiary-700" strokeWidth={1.8} />
        <span className={cn(styles.typed, "text-sm font-medium")} style={at(450)}>
          Psicología
        </span>
        <Check
          className={cn(styles.pop, "size-4 text-secondary-600")}
          strokeWidth={2.2}
          style={at(1150)}
        />
      </div>
      <div
        className={cn(
          styles.item,
          "mt-3 flex gap-2 text-xs text-neutral-700 *:flex *:h-8 *:items-center *:gap-1.5 *:rounded-control *:px-3",
        )}
        style={at(240)}
      >
        <span className="relative bg-neutral-50">
          <Video className="size-3.5" strokeWidth={1.8} /> Virtual
          <span
            className={cn(
              styles.fade,
              "absolute inset-0 flex items-center gap-1.5 rounded-[inherit] border border-tertiary-600 bg-tertiary-50 px-3 font-medium text-tertiary-800",
            )}
            style={at(1600)}
          >
            <Video className="size-3.5" strokeWidth={1.8} /> Virtual
          </span>
        </span>
        <span className="bg-neutral-50">
          <MapPin className="size-3.5" strokeWidth={1.8} /> Presencial
        </span>
      </div>
    </>
  );
}

function CompareScene() {
  return (
    <>
      <div className={cn(styles.item, "flex items-center gap-3")}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tertiary-50 text-tertiary-700">
          <UserRound className="size-5" strokeWidth={1.7} />
        </span>
        <div className="min-w-0">
          <p className="text-sm leading-tight font-semibold">Lic. Ana Torres</p>
          <p className="mt-1 text-xs text-neutral-500">Psicología · Virtual</p>
        </div>
        <p className="ml-auto self-start text-sm font-semibold text-tertiary-700">S/ 80</p>
      </div>
      <div className={cn(styles.fade, "my-4 h-px bg-neutral-100")} style={at(80)} />
      <p
        className={cn(styles.item, "flex items-center gap-2 text-xs font-medium text-neutral-700")}
        style={at(140)}
      >
        <CalendarDays className="size-4 text-tertiary-700" strokeWidth={1.8} />
        Jueves, 14 de enero
      </p>
      <div
        className={cn(
          styles.item,
          "mt-3 grid grid-cols-3 gap-2 text-[0.8125rem] font-medium tabular-nums *:flex *:h-10 *:items-center *:justify-center *:rounded-control *:bg-neutral-50",
        )}
        style={at(220)}
      >
        <span>09:00</span>
        <span className="relative">
          10:00
          <span
            className={cn(
              styles.fade,
              "absolute inset-0 flex items-center justify-center gap-1 rounded-[inherit] bg-primary-500 text-white",
            )}
            style={at(1300)}
          >
            10:00 <Check className="size-3.5" strokeWidth={2.4} />
          </span>
        </span>
        <span>11:00</span>
      </div>
    </>
  );
}

function ConfirmScene() {
  return (
    <>
      <span
        className={cn(
          styles.item,
          "flex size-10 items-center justify-center rounded-xl bg-tertiary-50 text-tertiary-700",
        )}
      >
        <ShieldCheck className="size-[1.125rem]" strokeWidth={1.8} />
      </span>
      <p className={cn(styles.item, "mt-4 text-[1.0625rem] font-semibold")} style={at(80)}>
        Confirma tu reserva
      </p>
      <div className={cn(styles.item, "mt-4 border-y border-neutral-100 py-3.5")} style={at(160)}>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <p>Consulta virtual</p>
          <p className="font-semibold">S/ 80</p>
        </div>
        <p className="mt-1 text-xs text-neutral-500">14 de enero · 10:00 a. m.</p>
      </div>
      <p
        className={cn(
          styles.item,
          "mt-3.5 flex items-center gap-2 text-xs font-medium text-secondary-600",
        )}
        style={at(900)}
      >
        <Lock className="size-3.5" strokeWidth={2} />
        Pago protegido
      </p>
    </>
  );
}

function DoneScene() {
  return (
    <div className="flex w-full flex-col items-center text-center">
      <span
        className={cn(
          styles.pop,
          "relative flex size-16 items-center justify-center rounded-full bg-secondary-50 text-secondary-600",
        )}
      >
        <span
          className={cn(styles.pulse, "absolute inset-0 rounded-full bg-secondary-200")}
          style={at(350)}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="relative size-7"
          fill="none"
          stroke="currentColor"
        >
          <path
            d="M5 12.5 10 17.5 19 7"
            pathLength={1}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={styles.draw}
            style={at(250)}
          />
        </svg>
      </span>
      <p className={cn(styles.item, "mt-4 text-[1.0625rem] font-semibold")} style={at(300)}>
        ¡Todo listo!
      </p>
      <p className={cn(styles.item, "mt-1 text-sm text-neutral-500")} style={at(380)}>
        Tu cita está confirmada.
      </p>
      <div
        className={cn(
          styles.item,
          "mt-5 flex w-full items-center gap-3 rounded-control bg-secondary-50 p-3.5 text-left",
        )}
        style={at(500)}
      >
        <Video className="size-[1.125rem] shrink-0 text-secondary-700" strokeWidth={1.8} />
        <div className="min-w-0">
          <p className="text-sm leading-tight font-semibold">Consulta virtual</p>
          <p className="mt-1 text-xs text-neutral-500">14 de enero · 10:00 a. m.</p>
        </div>
        <CircleCheck
          className={cn(styles.pop, "ml-auto size-[1.125rem] shrink-0 text-secondary-600")}
          strokeWidth={2}
          style={at(950)}
        />
      </div>
    </div>
  );
}

/** Una escena por paso, en el mismo orden que `steps`. */
const scenes = [
  { key: "search", Scene: SearchScene },
  { key: "compare", Scene: CompareScene },
  { key: "confirm", Scene: ConfirmScene },
  { key: "done", Scene: DoneScene },
];

/** Cruz de marca decorativa, detrás de la superficie. */
function BrandCross({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={className} fill="currentColor">
      <rect x="14" y="2" width="12" height="36" rx="4" />
      <rect x="2" y="14" width="36" height="12" rx="4" />
    </svg>
  );
}

/**
 * Stepper de "Cómo funciona" sincronizado con una escena que muestra cada paso sobre una sola
 * superficie. Se reproduce sola una única vez, al entrar al viewport (pausa si sale), y queda en
 * la confirmación. Cada paso se puede elegir para ver su escena; elegir uno detiene el avance
 * automático y volver a elegir el activo repite su animación.
 */
export function HowItWorksShowcase({
  steps,
  children,
}: {
  steps: HowItWorksStep[];
  /** Encabezado de la sección (eyebrow, título y bajada), sobre la lista de pasos. */
  children: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const replayTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = steps.length - 1;
  const [mode, setMode] = useState<Mode>("static");
  const [active, setActive] = useState(last);
  const [inView, setInView] = useState(false);
  const [replaying, setReplaying] = useState(false);

  useEffect(() => {
    const node = sceneRef.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let armed = false;
    // El primer aviso del observer llega apenas empieza a observar: ahí se prepara la animación.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!armed) {
          armed = true;
          setMode("playing");
          setActive(-1);
        }
        setInView(entry.isIntersecting);
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Un temporizador por paso: si la escena sale del viewport se cancela y, al volver, el paso
  // actual se muestra completo otra vez. Termina al llegar al último paso.
  useEffect(() => {
    if (mode !== "playing" || !inView) return;
    const timer = setTimeout(
      () => {
        setActive(active + 1);
        if (active + 1 >= last) setMode("done");
      },
      active < 0 ? START_MS : STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [mode, inView, active, last]);

  useEffect(() => () => clearTimeout(replayTimer.current), []);

  function select(index: number) {
    if (mode === "static") {
      setActive(index);
      return;
    }
    setMode("done");
    clearTimeout(replayTimer.current);
    if (index !== active) {
      setReplaying(false);
      setActive(index);
      return;
    }
    // Mismo paso: se oculta un instante para que sus piezas vuelvan a entrar.
    setReplaying(true);
    replayTimer.current = setTimeout(() => setReplaying(false), REPLAY_MS);
  }

  const progress = Math.max(active + 1, 0) / steps.length;

  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
      <Reveal className="lg:order-2">
        {children}
        <ol className="mt-9">
          {steps.map(({ title, description }, index) => {
            const isActive = index === active;
            const isLast = index === last;
            return (
              <li key={title} className={cn("relative", !isLast && "pb-8")}>
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute top-13 bottom-1.5 left-5.5 w-px -translate-x-1/2 overflow-hidden bg-neutral-200"
                  >
                    <span
                      className={cn(
                        "absolute inset-0 origin-top bg-tertiary-300 transition-transform duration-700 ease-out-soft",
                        active > index ? "scale-y-100" : "scale-y-0",
                      )}
                    />
                  </span>
                )}
                {/* Toda la fila es clicable: el botón del título se estira con `after:` sobre ella. */}
                <div className="group/step relative flex gap-5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors duration-500",
                      isActive
                        ? "bg-tertiary-700 text-white"
                        : "bg-tertiary-50 text-tertiary-700 group-has-[button:hover]/step:bg-tertiary-100",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="pt-2">
                    <h3 className="text-lg">
                      <button
                        type="button"
                        aria-current={isActive ? "step" : undefined}
                        onClick={() => select(index)}
                        className={cn(
                          "text-left transition-colors duration-500 outline-none after:absolute after:-inset-2 after:rounded-control focus-visible:after:outline-2 focus-visible:after:outline-primary-500",
                          isActive
                            ? "text-tertiary-700"
                            : "text-neutral-900 hover:text-tertiary-700",
                        )}
                      >
                        {title}
                      </button>
                    </h3>
                    <p className="mt-1 text-sm text-neutral-700 sm:text-base">{description}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </Reveal>

      <div
        ref={sceneRef}
        data-mode={mode}
        aria-hidden="true"
        className={cn(
          styles.stage,
          "relative mx-auto w-full max-w-[28rem] px-6 py-12 sm:px-10 lg:order-1",
        )}
      >
        <span className={cn(styles.blob, "absolute inset-x-0 inset-y-2")} />
        <span
          className={cn(
            styles.ring,
            "absolute inset-x-3 -top-1 bottom-6 border border-tertiary-200/70",
          )}
        />
        <BrandCross className="absolute top-6 left-5 size-12 -rotate-12 text-tertiary-200 motion-safe:animate-float-slow sm:left-9" />
        <span className="absolute right-7 bottom-9 text-xl leading-none font-medium text-tertiary-300 motion-safe:animate-float-alt">
          +
        </span>

        <div className="relative mx-auto w-full max-w-[21.5rem] -rotate-[1.5deg] rounded-[1.75rem] border border-neutral-100 bg-white px-6 pt-5 pb-6 text-neutral-900 shadow-card">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <span className="flex items-center gap-2 text-[0.9375rem] font-semibold">
              <Image
                src="/logos/isologo-mark.png"
                alt=""
                width={160}
                height={157}
                className="h-5 w-auto"
              />
              Calidoc
            </span>
            <span className="h-1 w-16 overflow-hidden rounded-full bg-neutral-100">
              <span
                className="block h-full origin-left rounded-full bg-tertiary-600 transition-transform duration-700 ease-out-soft"
                style={{ transform: `scaleX(${progress})` }}
              />
            </span>
          </div>
          <div className={cn(styles.scenes, "pt-5")}>
            {scenes.map(({ key, Scene }, index) => (
              <div
                key={key}
                data-active={index === active && !replaying}
                data-replay={(index === active && replaying) || undefined}
                className={styles.scene}
              >
                <Scene />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
