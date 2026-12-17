"use client";

import { Check, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { routes } from "@/shared/config/routes";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { PasswordField } from "@/shared/ui/PasswordField";
import { resetPassword } from "../actions/reset-password";
import { useFocusTitleOnChange } from "../hooks/use-focus-title";
import {
  type ResetPasswordField,
  resetPasswordFieldsSchema,
  resetPasswordSchema,
} from "../schemas/password-reset.schema";
import { AuthCard } from "./AuthCard";
import { AuthIcon } from "./AuthIcon";
import { InvalidResetLink } from "./InvalidResetLink";
import { NewPasswordField } from "./NewPasswordField";

type Step = { name: "form" } | { name: "done"; loginUrl: string } | { name: "invalid" };

/** Paso 3 (nueva contraseña), 4 (actualizada) y el estado de enlace inválido o expirado. */
export function ResetPasswordFlow({ token }: { token: string }) {
  const [step, setStep] = useState<Step>({ name: "form" });
  useFocusTitleOnChange(step.name);

  if (step.name === "invalid") return <InvalidResetLink />;
  if (step.name === "done") return <PasswordUpdated loginUrl={step.loginUrl} />;
  return (
    <NewPasswordForm
      token={token}
      onDone={(loginUrl) => setStep({ name: "done", loginUrl })}
      onLinkInvalid={() => setStep({ name: "invalid" })}
    />
  );
}

type FieldErrors = Partial<Record<ResetPasswordField, string>>;

const fieldOrder: ResetPasswordField[] = ["contrasena", "confirmacion"];

function NewPasswordForm({
  token,
  onDone,
  onLinkInvalid,
}: {
  token: string;
  onDone: (loginUrl: string) => void;
  onLinkInvalid: () => void;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function validateField(field: ResetPasswordField, form: HTMLFormElement | null) {
    if (!form) return;
    const values = Object.fromEntries(new FormData(form));
    let message = resetPasswordFieldsSchema.shape[field].safeParse(values[field]).error?.issues[0]
      ?.message;
    // La coincidencia solo se revisa cuando ya se escribió la confirmación.
    if (!message && field === "confirmacion" && values.contrasena !== values.confirmacion) {
      message = "Las contraseñas no coinciden.";
    }
    setErrors((current) => ({ ...current, [field]: message }));
  }

  function bind(field: ResetPasswordField) {
    return {
      name: field,
      error: errors[field],
      onBlur: (event: React.FocusEvent<HTMLInputElement>) =>
        validateField(field, event.currentTarget.form),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        if (errors[field]) validateField(field, event.currentTarget.form);
      },
    };
  }

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = resetPasswordSchema.safeParse(Object.fromEntries(new FormData(form)));

    if (!result.success) {
      const next: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as ResetPasswordField;
        next[field] ??= issue.message;
      }
      setErrors(next);
      const firstInvalid = fieldOrder.find((field) => next[field]);
      if (firstInvalid) form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setErrors({});
    setFormError(undefined);
    startTransition(async () => {
      const outcome = await resetPassword(token, result.data);
      if (outcome.ok) {
        onDone(outcome.redirectUrl ?? routes.login);
        return;
      }
      if (outcome.linkInvalid) {
        onLinkInvalid();
        return;
      }
      setFormError(outcome.message);
      if (outcome.fieldErrors) setErrors(outcome.fieldErrors);
    });
  }

  return (
    <AuthCard
      icon={<AuthIcon icon={LockKeyhole} />}
      title="Crea una nueva contraseña"
      description="Elige una contraseña segura para proteger tu cuenta."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <NewPasswordField
          label="Nueva contraseña"
          placeholder="Ingresa tu contraseña"
          required
          {...bind("contrasena")}
        />
        <PasswordField
          label="Confirmar contraseña"
          autoComplete="new-password"
          placeholder="Repite tu contraseña"
          required
          {...bind("confirmacion")}
        />
        {formError && (
          <p
            role="alert"
            className="rounded-xl bg-error/10 px-3.5 py-2.5 text-sm font-medium text-error-600"
          >
            {formError}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          className="mt-2 w-full"
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Restableciendo…" : "Restablecer contraseña"}
        </Button>
      </form>
    </AuthCard>
  );
}

const REDIRECT_SECONDS = 5;

function PasswordUpdated({ loginUrl }: { loginUrl: string }) {
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);
  const router = useRouter();

  useEffect(() => {
    if (seconds > 0) {
      const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
      return () => clearTimeout(timer);
    }
    // La API puede devolver el login del portal (otro origen): ahí se navega fuera de Next.
    const target = new URL(loginUrl, window.location.origin);
    if (target.origin === window.location.origin) {
      router.replace(`${target.pathname}${target.search}`);
    } else {
      window.location.assign(target.toString());
    }
  }, [seconds, loginUrl, router]);

  return (
    <AuthCard
      icon={<AuthIcon icon={Check} tone="success" />}
      title="¡Contraseña actualizada!"
      description="Ya puedes ingresar a tu cuenta con tu nueva contraseña."
      footer={
        <p>
          Serás redirigido automáticamente en {seconds} {seconds === 1 ? "segundo" : "segundos"}.
        </p>
      }
    >
      <ButtonLink href={loginUrl} replace size="lg" className="w-full">
        Iniciar sesión
      </ButtonLink>
    </AuthCard>
  );
}
