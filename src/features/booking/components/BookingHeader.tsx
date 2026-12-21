import { Check } from "lucide-react";
import { Container } from "@/shared/layout/Container";
import { Logo } from "@/shared/layout/Logo";
import { cn } from "@/shared/lib/utils/cn";

const STEPS = ["Datos del paciente", "Pago", "Confirmación"] as const;

/** Header de la reserva (Penpot 06–16): logo y los tres pasos, con el actual resaltado. */
export function BookingHeader({ current }: { current: 1 | 2 | 3 }) {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <Container className="flex h-[4.5rem] items-center justify-between gap-6">
        <Logo />
        <ol aria-label="Pasos de la reserva" className="flex items-center gap-2 sm:gap-3">
          {STEPS.map((label, index) => {
            const step = index + 1;
            const active = step === current;
            const done = step < current;
            return (
              <li key={label} className="flex items-center gap-2 sm:gap-3">
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-px w-6 sm:w-10",
                      step <= current ? "bg-primary-500" : "bg-neutral-300",
                    )}
                  />
                )}
                <span
                  aria-current={active ? "step" : undefined}
                  className="flex items-center gap-2.5"
                >
                  <span
                    className={cn(
                      "grid size-7.5 shrink-0 place-items-center rounded-full text-sm font-semibold",
                      active || done
                        ? "bg-primary-500 text-white"
                        : "bg-neutral-100 text-neutral-500",
                    )}
                  >
                    {done ? (
                      <>
                        <Check aria-hidden="true" className="size-4" />
                        <span className="sr-only">Completado:</span>
                      </>
                    ) : (
                      step
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-[0.9375rem]",
                      active
                        ? "font-medium text-primary-500"
                        : done
                          ? "hidden font-medium text-neutral-900 sm:inline"
                          : "hidden text-neutral-500 sm:inline",
                    )}
                  >
                    {label}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </Container>
    </header>
  );
}
