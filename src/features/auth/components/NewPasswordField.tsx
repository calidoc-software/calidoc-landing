"use client";

import { Check } from "lucide-react";
import { type ComponentProps, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { PasswordField } from "@/shared/ui/PasswordField";
import { PASSWORD_RULES } from "../schemas/password.schema";

type NewPasswordFieldProps = Omit<ComponentProps<typeof PasswordField>, "hint" | "autoComplete"> & {
  /**
   * Oculta el checklist hasta que el campo recibe foco, para que el formulario ocupe menos. Una vez
   * abierto solo se cierra al salir del campo con todos los requisitos cumplidos; con error, siempre
   * se muestra. El lector de pantalla lo lee igual al enfocar el campo (`aria-describedby`).
   */
  revealOnFocus?: boolean;
};

/**
 * Campo para crear una contraseña con el checklist de requisitos, que se va marcando mientras se
 * escribe. Con error en el campo, los requisitos que faltan se pintan en rojo.
 */
export function NewPasswordField({
  onChange,
  onFocus,
  onBlur,
  error,
  revealOnFocus = false,
  ...props
}: NewPasswordFieldProps) {
  const [value, setValue] = useState("");
  const [revealed, setRevealed] = useState(false);
  const checklistId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const open = !revealOnFocus || revealed || Boolean(error);

  return (
    <div ref={containerRef}>
      <PasswordField
        {...props}
        error={error}
        autoComplete="new-password"
        aria-describedby={checklistId}
        onFocus={(event) => {
          setRevealed(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          // Pasar al botón de mostrar contraseña no cuenta como salir del campo.
          const stillInside = containerRef.current?.contains(event.relatedTarget);
          if (!stillInside && PASSWORD_RULES.every((rule) => rule.test(value))) setRevealed(false);
          onBlur?.(event);
        }}
        onChange={(event) => {
          setValue(event.currentTarget.value);
          onChange?.(event);
        }}
      />
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-out-soft",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <ul
            id={checklistId}
            aria-label="Tu contraseña debe tener"
            className="grid gap-1.5 pt-3 sm:grid-cols-2"
          >
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(value);
              return (
                <li
                  key={rule.id}
                  className={cn(
                    "flex items-center gap-2 text-sm transition-colors duration-200",
                    met ? "text-secondary-600" : error ? "text-error-600" : "text-neutral-500",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "inline-flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                      met
                        ? "border-secondary-500 bg-secondary-500 text-white"
                        : error
                          ? "border-error-600"
                          : "border-neutral-300",
                    )}
                  >
                    <Check
                      size={11}
                      strokeWidth={3}
                      className={cn(
                        "transition-opacity duration-200",
                        met ? "opacity-100" : "opacity-0",
                      )}
                    />
                  </span>
                  {rule.label}
                  <span className="sr-only">{met ? ": cumplido" : ": pendiente"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
