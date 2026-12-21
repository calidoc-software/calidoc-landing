"use client";

import { CalendarDays, Check, MapPin, Search, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Estado de la animación, expuesto como `data-state` en la escena:
 * - sin valor: sin JS o sin IntersectionObserver → todo visible, sin animar.
 * - waiting: listo pero aún no entró al viewport → las piezas esperan ocultas.
 * - playing / paused: ya arrancó; pausa si la escena sale del viewport.
 */
type State = "waiting" | "playing" | "paused" | undefined;

const motionSafe = "motion-safe:group-data-[state=waiting]:opacity-0";
const paused = "motion-safe:group-data-[state=paused]:[animation-play-state:paused]";
const piece = `${motionSafe} motion-safe:group-data-[state=playing]:animate-assemble motion-safe:group-data-[state=paused]:animate-assemble ${paused}`;
const pieceSelect = `${motionSafe} motion-safe:group-data-[state=playing]:animate-select-time motion-safe:group-data-[state=paused]:animate-select-time ${paused}`;

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

/** A small appointment story that stays assembled after its entrance. */
export function AppointmentStory() {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>();

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        setState((prev) => {
          if (entry.isIntersecting) return "playing";
          return prev === "playing" ? "paused" : prev;
        });
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      setState(undefined);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-state={state}
      className="group mx-auto w-[min(100%,23.75rem)] text-neutral-900"
      aria-hidden="true"
    >
      <div className="relative flex flex-col items-start">
        <div
          className={`${piece} relative z-1 flex w-[calc(100%-3.5rem)] items-center gap-3.5 rounded-xl bg-tertiary-50 px-4 py-3.5 text-tertiary-800 max-[380px]:w-[calc(100%-1.5rem)]`}
          style={delay(100)}
        >
          <Search size={19} strokeWidth={1.7} />
          <div>
            <p className="text-[0.6875rem]">Encuentra tu especialista</p>
            <p className="mt-0.5 text-[0.9375rem] font-semibold">Psicología</p>
          </div>
          <span className="ml-auto flex text-tertiary-700">
            <Check size={15} />
          </span>
        </div>

        <span
          className={`${piece} absolute top-16 left-6 h-14 w-8 rounded-bl-2xl border-b border-l border-tertiary-200`}
          style={delay(500)}
        />

        <div
          className={`${piece} relative mt-6 ml-auto w-[calc(100%-2.5rem)] rounded-2xl bg-white p-5 shadow-raised max-[380px]:w-[calc(100%-1.5rem)] max-[380px]:p-4`}
          style={delay(650)}
        >
          <div className="flex items-center gap-2.5 text-[0.9375rem] font-semibold">
            <span className="text-tertiary-700">
              <CalendarDays size={20} strokeWidth={1.7} />
            </span>
            <p>Un espacio para ti</p>
          </div>
          <p className="mt-5 mb-2 text-xs text-neutral-700">Elige tu horario</p>
          <div className="flex gap-2 text-[0.8125rem] tabular-nums *:flex *:flex-1 *:items-center *:justify-center *:rounded-lg *:bg-neutral-50 *:px-0.5 *:py-2.5">
            <span>09:00</span>
            <span className="relative">
              10:00
              <span
                className={`${pieceSelect} absolute inset-0 flex items-center justify-center gap-1 rounded-[inherit] bg-primary-500 text-white`}
                style={delay(1500)}
              >
                10:00 <Check size={14} />
              </span>
            </span>
            <span>11:00</span>
          </div>
          <div className="mt-4 flex items-center gap-2.5 text-[0.6875rem] text-neutral-700 *:inline-flex *:items-center *:gap-1">
            <span>
              <Video size={14} strokeWidth={1.7} /> Virtual
            </span>
            <span className="text-neutral-500">o</span>
            <span>
              <MapPin size={14} strokeWidth={1.7} /> Presencial
            </span>
          </div>
        </div>

        <div
          className={`${piece} relative mt-4 flex w-[calc(100%-3rem)] items-center gap-3 rounded-xl bg-secondary-50 p-4 max-[380px]:w-[calc(100%-1rem)]`}
          style={delay(2300)}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary-100 text-secondary-700">
            <Check size={19} strokeWidth={2} />
          </span>
          <div className="text-secondary-800">
            <p className="text-sm font-semibold">Cita confirmada</p>
            <p className="mt-0.5 text-[0.6875rem]">Tu próximo paso es cuidarte.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
