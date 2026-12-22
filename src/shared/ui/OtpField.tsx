"use client";

import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from "input-otp";
import { useId } from "react";
import { cn } from "@/shared/lib/utils/cn";

type OtpFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Alineación de las casillas y del mensaje: centradas (por defecto) o a la izquierda. */
  align?: "center" | "start";
  /** Las casillas se reparten todo el ancho disponible en vez de tener un ancho fijo. */
  stretch?: boolean;
};

function Slot({
  char,
  isActive,
  hasFakeCaret,
  error,
  stretch,
}: SlotProps & { error: boolean; stretch: boolean }) {
  return (
    <div
      className={cn(
        "relative flex h-14 items-center justify-center rounded-field border bg-white text-xl font-semibold text-neutral-900 transition-colors duration-200",
        stretch ? "min-w-0 flex-1" : "w-11 sm:w-12",
        error
          ? "border-error-600"
          : isActive
            ? "border-primary-500 ring-3 ring-primary-500/15"
            : "border-neutral-300",
      )}
    >
      {char ??
        // Guion de casilla vacía, como en el diseño del modal de Yape.
        (stretch && !hasFakeCaret && <span className="text-base text-neutral-400">–</span>)}
      {hasFakeCaret && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="h-6 w-px animate-pulse bg-primary-500" />
        </span>
      )}
    </div>
  );
}

export function OtpField({
  label,
  value,
  onChange,
  onComplete,
  length = 6,
  error,
  disabled,
  autoFocus,
  align = "center",
  stretch = false,
}: OtpFieldProps) {
  const messageId = `${useId()}-message`;

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        stretch ? "w-full" : align === "center" ? "items-center" : "items-start",
      )}
    >
      <OTPInput
        maxLength={length}
        value={value}
        onChange={onChange}
        onComplete={onComplete}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        disabled={disabled}
        autoFocus={autoFocus}
        containerClassName={cn(
          "group flex items-center has-[:disabled]:opacity-50",
          stretch && "w-full",
        )}
        render={({ slots }) => (
          <div className={cn("flex", stretch ? "w-full gap-3" : "gap-2")}>
            {slots.map((slot, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: las casillas son posiciones fijas
              <Slot key={index} {...slot} error={Boolean(error)} stretch={stretch} />
            ))}
          </div>
        )}
      />
      {error && (
        <p id={messageId} className="text-sm font-medium text-error-600">
          {error}
        </p>
      )}
    </div>
  );
}
