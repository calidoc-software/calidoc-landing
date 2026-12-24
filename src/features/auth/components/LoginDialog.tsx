"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { LoginDialogContext } from "@/shared/lib/auth/login-dialog";
import { PatientAccessFlow } from "./PatientAccessFlow";

/**
 * Hace que "Iniciar sesión" del header abra un modal en vez de ir a /login (Penpot 21 → 25), para
 * que el paciente no pierda lo que estaba haciendo (búsqueda, filtros, horario elegido). Usa el
 * mismo flujo de acceso con código o contraseña que la reserva. Al iniciar sesión, la sesión se
 * relee, la página se re-renderiza sin perder su estado y el modal se cierra.
 */
export function LoginDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const controls = useMemo(() => ({ open: () => setOpen(true) }), []);

  return (
    <LoginDialogContext.Provider value={controls}>
      {children}
      {open && <LoginDialog onClose={() => setOpen(false)} />}
    </LoginDialogContext.Provider>
  );
}

function LoginDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    // showModal enfoca el primer control (la X); el paciente empieza escribiendo su correo.
    dialog.querySelector("input")?.focus();
  }, []);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: el clic es solo sobre el fondo; Escape cubre el teclado.
    <dialog
      ref={dialogRef}
      aria-label="Iniciar sesión"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(27.5rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.25rem] bg-white p-0 text-neutral-900 shadow-raised backdrop:bg-neutral-900/40"
    >
      <div className="relative px-6 pt-5 pb-7 sm:px-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-control text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
        <PatientAccessFlow variant="dialog" onSignedIn={onClose} />
      </div>
    </dialog>
  );
}
