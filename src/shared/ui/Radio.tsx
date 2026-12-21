import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils/cn";

/**
 * Radio del sistema (Penpot, pantallas de reserva y pago): círculo de 18 px con punto azul al
 * elegirse. Es un `<input type="radio">` nativo, así conserva teclado, foco y lectores de pantalla.
 */
export function Radio({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <input
      type="radio"
      className={cn(
        "size-4.5 shrink-0 cursor-pointer appearance-none rounded-full border border-neutral-400 bg-white transition-colors duration-150 checked:border-primary-500 checked:bg-[radial-gradient(circle,var(--color-primary-500)_0_4px,transparent_4.5px)] disabled:cursor-not-allowed disabled:bg-neutral-100",
        className,
      )}
      {...props}
    />
  );
}
