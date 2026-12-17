import type { ReactNode } from "react";
import { Logo } from "@/shared/layout/Logo";

type AuthCardProps = {
  title: string;
  description?: ReactNode;
  /** Icono del estado de la pantalla (ver `AuthIcon`), entre el logo y el título. */
  icon?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
};

export const AUTH_TITLE_ID = "auth-title";

export function AuthCard({ title, description, icon, children, footer }: AuthCardProps) {
  return (
    <section aria-labelledby={AUTH_TITLE_ID} className="relative z-10 w-full max-w-sm">
      <div className="flex flex-col items-center gap-5 text-center">
        <Logo />
        {icon}
        {/* tabIndex -1: los flujos de varios pasos mueven el foco al título al cambiar de paso. */}
        <h1 id={AUTH_TITLE_ID} tabIndex={-1} className="text-2xl outline-none sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="-mt-2 text-base leading-6 font-medium text-neutral-600">{description}</p>
        )}
      </div>
      {children && <div className="mt-8">{children}</div>}
      {footer && <div className="mt-6 text-center text-sm text-neutral-500">{footer}</div>}
    </section>
  );
}
