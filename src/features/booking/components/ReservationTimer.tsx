"use client";

import { Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";

/**
 * Plazo de pago que da calidoc-api al reservar (30 min). El checkout solo entrega el fin del plazo,
 * así que la barra se calcula sobre este total.
 */
const CHECKOUT_WINDOW_SECONDS = 30 * 60;

const formatRemaining = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * "Reserva temporal" (Penpot 12–14): cuenta regresiva y barra del tiempo que queda para pagar. Al
 * llegar a cero refresca la página, que muestra entonces la reserva vencida.
 */
export function ReservationTimer({ expiresAt }: { expiresAt: string }) {
  const router = useRouter();
  const deadline = Date.parse(expiresAt);
  // Se calcula tras montar: la hora del servidor y la del navegador no coinciden (hidratación).
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      return left;
    };
    if (tick() === 0) return;
    const id = window.setInterval(() => {
      if (tick() === 0) {
        window.clearInterval(id);
        router.refresh();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [deadline, router]);

  const progress = secondsLeft === null ? 1 : Math.min(1, secondsLeft / CHECKOUT_WINDOW_SECONDS);
  const urgent = secondsLeft !== null && secondsLeft <= 120;

  return (
    <section
      aria-label="Tiempo para completar el pago"
      className="rounded-xl border border-neutral-200 bg-white px-4 pt-3.5 pb-3"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-500">
          <Clock aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.9375rem] leading-tight font-semibold text-neutral-900">
            Reserva temporal
          </p>
          <p className="mt-0.5 text-[0.8125rem] text-neutral-500">Tiempo restante para pagar</p>
        </div>
        <p
          className={cn(
            "text-xl font-semibold tabular-nums",
            urgent ? "text-accent-600" : "text-primary-500",
          )}
        >
          {secondsLeft === null ? "--:--" : formatRemaining(secondsLeft)}
        </p>
      </div>
      <div aria-hidden="true" className="mt-3 h-1 overflow-hidden rounded-full bg-neutral-100">
        <div
          className={cn(
            "h-full origin-left rounded-full transition-transform duration-1000 ease-linear motion-reduce:transition-none",
            urgent ? "bg-accent-500" : "bg-primary-500",
          )}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </section>
  );
}
