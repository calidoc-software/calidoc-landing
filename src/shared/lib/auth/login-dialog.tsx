"use client";

import { createContext, useContext } from "react";

/**
 * Abre el modal de acceso de la página actual. Lo provee `LoginDialogProvider` (features/auth) en
 * las páginas donde iniciar sesión no debe sacar al paciente de lo que estaba haciendo (p. ej. la
 * búsqueda). Sin proveedor, el header enlaza a la página de login como siempre.
 */
export type LoginDialogControls = { open: () => void };

export const LoginDialogContext = createContext<LoginDialogControls | null>(null);

export function useLoginDialog() {
  return useContext(LoginDialogContext);
}
