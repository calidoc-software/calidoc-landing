"use client";

import { useEffect, useRef } from "react";
import { AUTH_TITLE_ID } from "../components/AuthCard";

/**
 * Mueve el foco al título de la `AuthCard` cuando cambia `step` (no en el primer render), para que
 * el lector de pantalla anuncie el nuevo paso del flujo.
 */
export function useFocusTitleOnChange(step: string) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.getElementById(AUTH_TITLE_ID)?.focus();
  }, [step]);
}
