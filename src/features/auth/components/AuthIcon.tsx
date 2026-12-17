import type { LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils/cn";

const tones = {
  primary: "bg-primary-50 text-primary-500",
  success: "bg-secondary-50 text-secondary-600",
  warning: "bg-accent-500/10 text-accent-600",
} as const;

/** Icono decorativo del estado de una pantalla de auth (llave, correo, éxito, aviso…). */
export function AuthIcon({
  icon: Icon,
  tone = "primary",
}: {
  icon: LucideIcon;
  tone?: keyof typeof tones;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-16 items-center justify-center rounded-2xl", tones[tone])}
    >
      <Icon size={28} strokeWidth={1.75} />
    </span>
  );
}
