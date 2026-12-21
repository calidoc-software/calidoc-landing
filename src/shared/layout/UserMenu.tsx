"use client";

import { CalendarDays, ChevronDown, LogOut, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { routes } from "@/shared/config/routes";
import type { SessionUser } from "@/shared/lib/auth/session";
import { cn } from "@/shared/lib/utils/cn";

type UserMenuProps = {
  user: SessionUser;
  onLogout: () => void;
  loggingOut: boolean;
};

const itemStyles =
  "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left text-[0.9375rem] text-neutral-900 transition-colors duration-200 hover:bg-neutral-50 disabled:opacity-60 [&>svg]:text-neutral-500";

const initialsOf = (user: SessionUser) =>
  `${user.firstName.trim().charAt(0)}${user.lastName.trim().charAt(0)}`.toUpperCase();

/**
 * Foto del usuario o, si no tiene (o no carga), sus iniciales sobre turquesa. Con `online`, un punto
 * verde abajo a la derecha indica la sesión iniciada (decorativo: el estado ya lo dice el aria-label).
 */
export function Avatar({
  user,
  online = false,
  className,
}: {
  user: SessionUser;
  online?: boolean;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const photo = user.profilePhotoUrl;
  const showPhoto = photo && failedUrl !== photo;

  return (
    <span className={cn("relative inline-flex size-11 shrink-0", className)}>
      <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-tertiary-50 font-semibold text-tertiary-700">
        {showPhoto ? (
          <Image
            src={photo}
            alt=""
            width={56}
            height={56}
            onError={() => setFailedUrl(photo)}
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{initialsOf(user)}</span>
        )}
      </span>
      {online && (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 size-3 rounded-full bg-secondary-500 ring-2 ring-white"
        />
      )}
    </span>
  );
}

/** Enlaces de la cuenta. Abren el portal (traspaso de sesión), por eso no se prefetchean. */
export function AccountLinks({
  onNavigate,
  onLogout,
  loggingOut,
}: {
  onNavigate?: () => void;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  return (
    <>
      <Link
        href={routes.myAppointments}
        prefetch={false}
        onClick={onNavigate}
        className={itemStyles}
      >
        <CalendarDays size={20} aria-hidden="true" />
        Mis citas
      </Link>
      <Link href={routes.myProfile} prefetch={false} onClick={onNavigate} className={itemStyles}>
        <User size={20} aria-hidden="true" />
        Mi perfil
      </Link>
      <hr className="my-2 border-neutral-200" />
      <button type="button" onClick={onLogout} disabled={loggingOut} className={itemStyles}>
        <LogOut size={20} aria-hidden="true" />
        {loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
    </>
  );
}

export function UserMenu({ user, onLogout, loggingOut }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Menú de tu cuenta, sesión iniciada"
        onClick={() => setOpen((value) => !value)}
        className="group flex items-center gap-2 rounded-full p-0.5 pr-1.5 transition-colors duration-200 hover:bg-neutral-100"
      >
        <Avatar user={user} online />
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={cn(
            "text-neutral-500 transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 top-full z-50 mt-3 w-80 rounded-2xl border border-neutral-200 bg-white p-3 shadow-raised"
        >
          <div className="flex items-center gap-3.5 px-3 pt-3 pb-4">
            <Avatar user={user} className="size-14 text-lg" />
            <div className="min-w-0">
              <p className="truncate text-[1.0625rem] font-semibold text-neutral-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-sm text-neutral-500">{user.email}</p>
            </div>
          </div>
          <hr className="mb-2 border-neutral-200" />
          <div className="flex flex-col">
            <AccountLinks
              onNavigate={() => setOpen(false)}
              onLogout={onLogout}
              loggingOut={loggingOut}
            />
          </div>
        </div>
      )}
    </div>
  );
}
