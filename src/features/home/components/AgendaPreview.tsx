"use client";

import { CalendarDays, Check, MapPin, Plus, Video } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

type Modality = "Virtual" | "Presencial";

type Slot = {
  time: string;
  modality: Modality;
  /** Milisegundos desde que arranca la secuencia en que se reserva; null si no se anima. */
  bookAt: number | null;
  /** Llega y se queda libre. */
  free?: boolean;
};

const slots: Slot[] = [
  { time: "9:00", modality: "Presencial", bookAt: null },
  { time: "10:00", modality: "Virtual", bookAt: null },
  { time: "11:00", modality: "Virtual", bookAt: 800 },
  { time: "12:00", modality: "Presencial", bookAt: 2600 },
  { time: "13:00", modality: "Virtual", bookAt: null, free: true },
];

/** La secuencia termina en ~5 s; el resto es pausa con la agenda completa para que se lea. */
const RUN_MS = 9000;
const RESET_MS = 1200;
const START_MS = 700;

const iconBubble = "flex size-8 items-center justify-center rounded-full";
const fade = "transition-opacity duration-500";
const withDelay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const delayed = "group-data-run:[transition-delay:var(--d)]";

function ModalityIcon({ modality }: { modality: Modality }) {
  const Icon = modality === "Virtual" ? Video : MapPin;
  return <Icon size={16} aria-hidden />;
}

function StaticSlot({ time, modality, free }: Slot) {
  return (
    <li
      className={
        free
          ? "flex items-center gap-3 rounded-lg border border-dashed border-neutral-300 bg-white px-3 py-2.5"
          : "flex items-center gap-3 rounded-lg border border-primary-200 bg-primary-50 px-3 py-2.5"
      }
    >
      <span className="w-12 text-sm font-semibold text-neutral-900 tabular-nums">{time}</span>
      {free ? (
        <>
          <span className={`${iconBubble} bg-neutral-100 text-neutral-400`}>
            <Plus size={16} aria-hidden />
          </span>
          <span className="flex-1 text-sm text-neutral-400">Disponible</span>
        </>
      ) : (
        <>
          <span className={`${iconBubble} bg-primary-100 text-primary-600`}>
            <ModalityIcon modality={modality} />
          </span>
          <span className="flex-1 text-sm font-semibold text-primary-800">
            Reservada <span className="font-medium text-primary-600">· {modality}</span>
          </span>
        </>
      )}
    </li>
  );
}

function BookingSlot({ time, modality, bookAt }: Slot & { bookAt: number }) {
  const style = withDelay(bookAt);
  return (
    <li
      className={`flex items-center gap-3 rounded-lg border border-dashed border-neutral-300 bg-white px-3 py-2.5 transition-colors duration-500 group-data-run:border-solid group-data-run:border-primary-200 group-data-run:bg-primary-50 ${delayed}`}
      style={style}
    >
      <span className="w-12 text-sm font-semibold text-neutral-900 tabular-nums">{time}</span>

      <span className="relative size-8 shrink-0">
        <span
          className={`${iconBubble} absolute inset-0 bg-neutral-100 text-neutral-400 ${fade} group-data-run:opacity-0 ${delayed}`}
          style={style}
        >
          <Plus size={16} aria-hidden />
        </span>
        <span
          className={`${iconBubble} absolute inset-0 bg-primary-100 text-primary-600 opacity-0 ${fade} group-data-run:opacity-100 ${delayed}`}
          style={style}
        >
          <ModalityIcon modality={modality} />
        </span>
      </span>

      <span className="relative flex-1 text-sm">
        <span
          className={`absolute inset-0 flex items-center text-neutral-400 ${fade} group-data-run:opacity-0 ${delayed}`}
          style={style}
        >
          Disponible
        </span>
        <span
          className={`font-semibold text-primary-800 opacity-0 ${fade} group-data-run:opacity-100 ${delayed}`}
          style={style}
        >
          Reservada <span className="font-medium text-primary-600">· {modality}</span>
        </span>
      </span>

      <span
        className={`flex size-5 scale-50 items-center justify-center rounded-full bg-secondary-500 text-white opacity-0 transition-all duration-500 group-data-run:scale-100 group-data-run:opacity-100 ${delayed}`}
        style={withDelay(bookAt + 150)}
      >
        <Check size={12} strokeWidth={3} aria-hidden />
      </span>
    </li>
  );
}

/**
 * Agenda de ejemplo que se llena sola: las citas de 11:00 y 12:00 se reservan una tras otra, se
 * mantiene el resultado unos segundos y vuelve a empezar. Decorativa, solo `opacity`/`transform`.
 * Corre únicamente mientras está en pantalla y sin movimiento si el usuario lo reduce.
 */
export function AgendaPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cycle = (next: boolean) => {
      setRun(next);
      timer = setTimeout(() => cycle(!next), next ? RUN_MS : RESET_MS);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry?.isIntersecting && reduced) {
          setRun(true);
        } else if (entry?.isIntersecting) {
          timer = setTimeout(() => cycle(true), START_MS);
        } else {
          setRun(false);
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      data-run={run || undefined}
      className="group relative mx-auto w-full max-w-md"
    >
      {slots.map(({ time, bookAt }) =>
        bookAt === null ? null : (
          <div
            key={time}
            className="pointer-events-none absolute -top-3 right-4 z-10 flex items-center gap-1.5 rounded-full bg-secondary-500 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-raised group-data-run:animate-toast"
            style={{ animationDelay: `${bookAt - 200}ms` }}
          >
            <Check size={12} strokeWidth={3} />
            Nueva reserva · {time}
          </div>
        ),
      )}

      <div className="rounded-2xl bg-white p-5 shadow-raised">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
            <CalendarDays size={18} className="text-tertiary-600" />
            Mi agenda · Hoy
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-50 px-2.5 py-1 text-xs font-semibold text-secondary-700">
            <span className="size-1.5 rounded-full bg-secondary-500" />
            En línea
          </span>
        </div>

        <ul className="mt-4 space-y-2">
          {slots.map((slot) =>
            slot.bookAt === null ? (
              <StaticSlot key={slot.time} {...slot} />
            ) : (
              <BookingSlot key={slot.time} {...slot} bookAt={slot.bookAt} />
            ),
          )}
        </ul>

        <div className="mt-4 border-t border-neutral-200 pt-4">
          <p className="text-xs font-medium text-neutral-500">Horarios ocupados</p>
          <div className="mt-2 flex gap-1.5">
            {slots.map(({ time, bookAt, free }) => {
              const bar = "h-1.5 flex-1 rounded-full";
              if (free) return <span key={time} className={`${bar} bg-neutral-200`} />;
              if (bookAt === null) return <span key={time} className={`${bar} bg-primary-500`} />;
              return (
                <span
                  key={time}
                  className={`${bar} bg-neutral-200 transition-colors duration-500 group-data-run:bg-primary-500 ${delayed}`}
                  style={withDelay(bookAt)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
