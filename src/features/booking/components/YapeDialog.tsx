"use client";

import { Lock, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { Money } from "@/features/doctors";
import { routes } from "@/shared/config/routes";
import { Button } from "@/shared/ui/Button";
import { OtpField } from "@/shared/ui/OtpField";
import { TextField } from "@/shared/ui/TextField";
import { digitsOnly } from "../lib/card";
import { createYapeToken } from "../lib/culqi-token";
import { formatTotal } from "../lib/format";

/** `987654321` → `987 654 321`. */
const formatPhone = (value: string) =>
  digitsOnly(value)
    .slice(0, 9)
    .replace(/(\d{3})(?=\d)/g, "$1 ");

type YapeErrors = { phone?: string; otp?: string };

type YapeDialogProps = {
  total: Money;
  accepted: boolean;
  onAcceptedChange: (accepted: boolean) => void;
  /** Cobra la cita con el token `ype_…`; devuelve el mensaje de error si el pago no se aprobó. */
  onPay: (yapeToken: string) => Promise<string | undefined>;
  onClose: () => void;
};

/**
 * Modal de pago con Yape: el paciente ingresa su celular y el código de aprobación que
 * genera la app; se crea el token directo contra Culqi y con él se cobra la cita.
 */
export function YapeDialog({ total, accepted, onAcceptedChange, onPay, onClose }: YapeDialogProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [errors, setErrors] = useState<YapeErrors>({});
  const [error, setError] = useState<string>();
  const [paying, startPaying] = useTransition();
  const [showSteps, setShowSteps] = useState(false);
  const amount = formatTotal(total);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function close() {
    if (!paying) onClose();
  }

  function confirm() {
    setError(undefined);
    const digits = digitsOnly(phone);
    const next: YapeErrors = {};
    if (!/^9\d{8}$/.test(digits)) next.phone = "Ingresa tu celular de 9 dígitos.";
    if (otp.length !== 6) next.otp = "Ingresa los 6 dígitos del código.";
    setErrors(next);
    if (next.phone || next.otp) return;

    startPaying(async () => {
      const token = await createYapeToken({ phone: digits, otp, amount: total.amount });
      // El código de aprobación es de un solo uso: para otro intento hay que generar uno nuevo.
      setOtp("");
      if (!token.ok) {
        setError(token.message);
        return;
      }
      const message = await onPay(token.token);
      if (message) setError(message);
    });
  }

  const stepsId = `${id}-steps`;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: el clic es solo sobre el fondo; Escape cubre el teclado.
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => event.target === event.currentTarget && close()}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(32.5rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.25rem] bg-white p-0 text-neutral-900 shadow-raised backdrop:bg-neutral-900/40"
    >
      <div className="flex flex-col p-6 sm:px-8.5 sm:py-7.5">
        <header className="flex items-center justify-between gap-4">
          <h2 id={`${id}-title`} className="text-[1.625rem] font-semibold">
            Paga con Yape
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={paying}
            aria-label="Cerrar"
            className="-mr-2 grid size-9 place-items-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        </header>

        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-yape-100 bg-yape-50 px-5 py-4">
          <div>
            <p className="text-[0.9375rem] text-neutral-500">Total a pagar</p>
            <p className="text-[2rem] leading-tight font-semibold text-yape-700">{amount}</p>
          </div>
          <span className="grid size-18 shrink-0 place-items-center rounded-full bg-white">
            <Image src="/images/pagos/yape.png" alt="Yape" width={34} height={43} />
          </span>
        </div>

        <form
          noValidate
          className="mt-6 flex flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            confirm();
          }}
        >
          <TextField
            label="Celular asociado a Yape"
            type="tel"
            autoComplete="tel-national"
            inputMode="numeric"
            placeholder="9XX XXX XXX"
            value={phone}
            error={errors.phone}
            disabled={paying}
            onChange={(event) => {
              setPhone(formatPhone(event.target.value));
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
            leading={
              <span className="flex items-center gap-3 text-base text-neutral-900">
                +51
                <span aria-hidden="true" className="h-5 w-px bg-neutral-200" />
              </span>
            }
            leadingPadding="pl-16"
          />

          <div className="mt-5 mb-2 flex items-baseline justify-between gap-4">
            <p className="text-sm font-medium text-neutral-900">Código de aprobación</p>
            <button
              type="button"
              aria-expanded={showSteps}
              aria-controls={stepsId}
              onClick={() => setShowSteps((current) => !current)}
              className="text-sm font-medium text-primary-500 hover:text-primary-400 hover:underline"
            >
              {showSteps ? "Ocultar pasos" : "¿Cómo obtenerlo?"}
            </button>
          </div>
          <OtpField
            label="Código de aprobación"
            stretch
            value={otp}
            error={errors.otp}
            disabled={paying}
            onChange={(value) => {
              setOtp(value);
              setErrors((current) => ({ ...current, otp: undefined }));
            }}
          />

          {showSteps && (
            <div id={stepsId} className="mt-4 rounded-xl bg-primary-50 px-4 py-4">
              <ol className="flex flex-col gap-2.5 text-sm text-neutral-900">
                {[
                  "Abre Yape en tu celular e inicia sesión.",
                  "Entra en «Aprobar compras» y busca el código.",
                  "Vuelve a Calidoc e ingresa el código en las 6 casillas.",
                ].map((step, index) => (
                  <li key={step} className="flex items-center gap-3">
                    <span className="grid size-5.5 shrink-0 place-items-center rounded-full bg-primary-100 text-xs font-semibold text-primary-600">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-3.5 text-center text-[0.8125rem] text-neutral-500">
                El código cambia cada 2 minutos y solo se puede usar una vez.
              </p>
            </div>
          )}

          <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-neutral-900">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => onAcceptedChange(event.target.checked)}
              disabled={paying}
              className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded accent-primary-500"
            />
            <span>
              Acepto las{" "}
              <a
                href={routes.terms}
                target="_blank"
                rel="noopener"
                className="text-primary-500 hover:text-primary-400 hover:underline"
              >
                condiciones de reserva y cancelación
              </a>
              .
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-control bg-error/10 px-3.5 py-2.5 text-sm font-medium text-error-600"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            shape="control"
            disabled={!accepted || paying}
            aria-busy={paying}
            className="mt-6 w-full"
          >
            {paying ? "Procesando pago…" : `Pagar ${amount}`}
          </Button>
        </form>

        <p className="mt-4 flex items-center justify-center gap-2 text-[0.8125rem] text-neutral-500">
          <Lock aria-hidden="true" className="size-4" />
          Procesamos tu pago de forma segura.
        </p>
        <button
          type="button"
          onClick={close}
          disabled={paying}
          className="mt-5 self-center text-[0.9375rem] font-medium text-primary-500 hover:text-primary-400 hover:underline"
        >
          Volver a métodos de pago
        </button>
      </div>
    </dialog>
  );
}
