"use client";

import { Info, KeyRound, Mail } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/shared/ui/Button";
import { TextField } from "@/shared/ui/TextField";
import { requestPasswordReset } from "../actions/request-password-reset";
import { useFocusTitleOnChange } from "../hooks/use-focus-title";
import { forgotPasswordSchema } from "../schemas/password-reset.schema";
import { AuthCard } from "./AuthCard";
import { AuthIcon } from "./AuthIcon";
import { BackToLoginLink } from "./BackToLoginLink";

type Step = "form" | "sent";

/** Paso 1 (pedir el enlace) y paso 2 (revisa tu correo) de la recuperación de contraseña. */
export function ForgotPasswordFlow({ source }: { source: string }) {
  const [step, setStep] = useState<Step>("form");
  const [email, setEmail] = useState("");
  useFocusTitleOnChange(step);

  return step === "form" ? (
    <RequestForm
      source={source}
      defaultEmail={email}
      onSent={(sentTo) => {
        setEmail(sentTo);
        setStep("sent");
      }}
    />
  ) : (
    <EmailSent source={source} email={email} onChangeEmail={() => setStep("form")} />
  );
}

function RequestForm({
  source,
  defaultEmail,
  onSent,
}: {
  source: string;
  defaultEmail: string;
  onSent: (email: string) => void;
}) {
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function validate(value: string) {
    const result = forgotPasswordSchema.shape.correo.safeParse(value);
    setError(result.success ? undefined : result.error.issues[0]?.message);
  }

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = forgotPasswordSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      setError(result.error.issues[0]?.message);
      form.querySelector<HTMLInputElement>('[name="correo"]')?.focus();
      return;
    }

    setError(undefined);
    setFormError(undefined);
    startTransition(async () => {
      const outcome = await requestPasswordReset(result.data, source);
      if (!outcome.ok) {
        setFormError(outcome.message);
        if (outcome.fieldError) setError(outcome.fieldError);
        return;
      }
      onSent(result.data.correo);
    });
  }

  return (
    <AuthCard
      icon={<AuthIcon icon={KeyRound} />}
      title="¿Olvidaste tu contraseña?"
      description="Ingresa tu correo electrónico y te enviaremos un enlace para recuperar tu contraseña."
      footer={<BackToLoginLink />}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        <TextField
          name="correo"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="tucorreo@ejemplo.com"
          defaultValue={defaultEmail}
          required
          error={error}
          onBlur={(event) => validate(event.currentTarget.value)}
          onChange={(event) => {
            if (error) validate(event.currentTarget.value);
          }}
        />
        {formError && (
          <p
            role="alert"
            className="rounded-xl bg-error/10 px-3.5 py-2.5 text-sm font-medium text-error-600"
          >
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={pending} aria-busy={pending}>
          {pending ? "Enviando enlace…" : "Enviar enlace"}
        </Button>
      </form>
    </AuthCard>
  );
}

function EmailSent({
  source,
  email,
  onChangeEmail,
}: {
  source: string;
  email: string;
  onChangeEmail: () => void;
}) {
  const [status, setStatus] = useState<{ ok: boolean; message: string }>();
  const [pending, startTransition] = useTransition();

  function resend() {
    setStatus(undefined);
    startTransition(async () => {
      const outcome = await requestPasswordReset({ correo: email }, source);
      setStatus(
        outcome.ok
          ? { ok: true, message: "Te enviamos un nuevo enlace." }
          : { ok: false, message: outcome.message },
      );
    });
  }

  const linkClass =
    "text-sm font-semibold text-primary-500 hover:text-primary-400 hover:underline active:text-primary-600 disabled:pointer-events-none disabled:opacity-50";

  return (
    <AuthCard
      icon={<AuthIcon icon={Mail} />}
      title="Revisa tu correo"
      description="Si existe una cuenta asociada a tu correo, recibirás un enlace para recuperar tu contraseña."
      footer={<BackToLoginLink />}
    >
      <div className="flex flex-col items-center gap-6">
        <p className="flex w-full items-start gap-3 rounded-xl bg-neutral-100 px-4 py-3 text-left text-sm text-neutral-700">
          <Info aria-hidden size={18} className="mt-0.5 shrink-0 text-neutral-500" />
          Revisa también tu bandeja de correo no deseado.
        </p>

        <div className="flex flex-col items-center gap-2.5 text-center">
          <p className="text-sm text-neutral-500">¿No recibiste el correo?</p>
          <button
            type="button"
            onClick={resend}
            disabled={pending}
            aria-busy={pending}
            className={linkClass}
          >
            {pending ? "Reenviando enlace…" : "Reenviar enlace"}
          </button>
          <button type="button" onClick={onChangeEmail} className={linkClass}>
            Cambiar correo electrónico
          </button>
          <p
            role="status"
            className={
              status?.ok === false
                ? "text-sm font-medium text-error-600"
                : "text-sm font-medium text-secondary-600"
            }
          >
            {status?.message}
          </p>
        </div>
      </div>
    </AuthCard>
  );
}
