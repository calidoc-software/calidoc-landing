import { CalendarCheck, Lock, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

const tones = {
  success: "bg-secondary-500/10 text-secondary-600",
  primary: "bg-tertiary-50 text-tertiary-700",
  accent: "bg-accent-500/15 text-accent-600",
} as const;

function FloatingCard({
  icon,
  tone,
  title,
  detail,
  className,
}: {
  icon: ReactNode;
  tone: keyof typeof tones;
  title: string;
  detail: string;
  className: string;
}) {
  return (
    <div
      className={`absolute flex w-[14.5rem] items-center gap-3 rounded-2xl py-3 pr-5 pl-3 bg-white/75 shadow-card backdrop-blur-sm will-change-transform ${className}`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}
      >
        {icon}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-neutral-900">{title}</span>
        <span className="text-xs font-medium text-neutral-700">{detail}</span>
      </span>
    </div>
  );
}

export function HeroFloatingCards() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute right-0 bottom-0 z-5 hidden aspect-[1376/768] w-[min(72%,1280px)] xl:block"
    >
      <FloatingCard
        icon={<ShieldCheck size={20} />}
        tone="accent"
        title="Profesional verificado"
        detail="Especialista de confianza"
        className="top-[10%] left-[56%] animate-float"
      />
      <FloatingCard
        icon={<CalendarCheck size={20} />}
        tone="success"
        title="Cita confirmada"
        detail="Virtual · 4:30 p. m."
        className="top-[36%] left-[34%] animate-float-slow"
      />
      <FloatingCard
        icon={<Lock size={20} />}
        tone="primary"
        title="Pago seguro"
        detail="Con tarjeta o Yape"
        className="top-[72%] right-[calc(max(0px,(100vw-88rem)/2)+3rem)] animate-float-alt"
      />
    </div>
  );
}
