import { cn } from "@/shared/lib/utils/cn";

/** Bloque de carga. Decorativo: el estado se anuncia aparte (p. ej. con `aria-busy` o un `role="status"`). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block animate-pulse bg-neutral-200 motion-reduce:animate-none",
        // Radio por defecto solo si no se pide otro (dos clases rounded-* chocan entre sí).
        className?.includes("rounded-") ? undefined : "rounded-md",
        className,
      )}
    />
  );
}
