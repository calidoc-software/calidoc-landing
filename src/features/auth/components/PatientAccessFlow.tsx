"use client";

import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { routes } from "@/shared/config/routes";
import { env } from "@/shared/lib/env";
import { cn } from "@/shared/lib/utils/cn";
import { Button } from "@/shared/ui/Button";
import { OtpField } from "@/shared/ui/OtpField";
import { PasswordField } from "@/shared/ui/PasswordField";
import { TextField } from "@/shared/ui/TextField";
import { login } from "../actions/login";
import { continueWithGoogle } from "../actions/login-with-google";
import { completeAccount, requestAccessCode, verifyAccessCode } from "../actions/patient-access";
import { type LoginField, loginSchema } from "../schemas/login.schema";
import { OTP_LENGTH } from "../schemas/otp.schema";
import type { CompleteAccountField } from "../schemas/patient-access.schema";
import { GoogleLoginButton } from "./GoogleLoginButton";

type Step =
  | { name: "email"; email?: string }
  | { name: "password"; email: string }
  | { name: "code"; email: string; resendAt: number }
  | { name: "account"; email: string };

/**
 * `page`: dentro de la página de reserva (Penpot 06 → 08, 11). `dialog`: en el modal de acceso
 * de la búsqueda (Penpot 21 → 25), centrado, con el isotipo y botones pill.
 */
export type AccessVariant = "page" | "dialog";

const titleClass = "text-2xl font-semibold text-neutral-900 outline-none";
const textClass = "mt-1.5 text-[0.9375rem] text-neutral-500";
const linkClass =
  "font-medium text-primary-500 transition-colors hover:text-primary-400 hover:underline active:text-primary-600";

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-control bg-error/10 px-3.5 py-2.5 text-sm font-medium text-error-600"
    >
      {message}
    </p>
  );
}

/** Bandera del Perú (rojo-blanco-rojo) para el prefijo del celular. */
function PeruFlag() {
  return (
    <svg viewBox="0 0 3 2" width="18" height="12" aria-hidden="true" className="rounded-[2px]">
      <rect width="3" height="2" fill="#D91023" />
      <rect x="1" width="1" height="2" fill="#FFFFFF" />
    </svg>
  );
}

/** Segundos que faltan para poder reenviar el código. */
function useSecondsLeft(until: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= Date.now()) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [until]);
  return Math.max(0, Math.ceil((until - now) / 1000));
}

const formatCountdown = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

type TitleRef = React.RefObject<HTMLHeadingElement | null>;

/** Título y texto de cada paso: a la izquierda en la página; centrado y con isotipo en el modal. */
function StepHeader({
  variant,
  titleRef,
  title,
  children,
}: {
  variant: AccessVariant;
  titleRef: TitleRef;
  title: string;
  children?: React.ReactNode;
}) {
  if (variant === "page") {
    return (
      <>
        <h2 ref={titleRef} tabIndex={-1} className={titleClass}>
          {title}
        </h2>
        {children && <div className={textClass}>{children}</div>}
      </>
    );
  }
  return (
    <div className="flex flex-col items-center text-center">
      <Image
        src="/logos/isologo-mark.png"
        alt=""
        width={160}
        height={157}
        className="h-13 w-auto"
      />
      <h2
        ref={titleRef}
        tabIndex={-1}
        className="mt-4 text-[1.6875rem] font-semibold text-neutral-900 outline-none"
      >
        {title}
      </h2>
      {children && <div className="mt-1.5 text-[0.9375rem] text-neutral-500">{children}</div>}
    </div>
  );
}

/** Botón principal del paso: control con flecha en la página, pill sin flecha en el modal. */
function SubmitButton({
  variant,
  pending,
  label,
  pendingLabel,
  disabled,
  className,
}: {
  variant: AccessVariant;
  pending: boolean;
  label: string;
  pendingLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      size="lg"
      shape={variant === "page" ? "control" : "pill"}
      disabled={disabled ?? pending}
      aria-busy={pending}
      className={className}
    >
      {pending ? pendingLabel : label}
      {!pending && variant === "page" && <ArrowRight aria-hidden="true" className="size-4" />}
    </Button>
  );
}

type PatientAccessFlowProps = {
  variant?: AccessVariant;
  /** Se llama con la sesión ya iniciada y la página re-renderizada (p. ej. para cerrar el modal). */
  onSignedIn?: () => void;
};

/**
 * Acceso del paciente sin contraseña: correo, código de 6 dígitos y, si el correo no tiene cuenta,
 * sus datos. Al terminar la sesión queda iniciada en el servidor y la página se vuelve a renderizar
 * con ella, sin perder el estado de la página. Con contraseña se entra directo, sin código. Google se
 * habilita en la siguiente fase.
 */
export function PatientAccessFlow({ variant = "page", onSignedIn }: PatientAccessFlowProps) {
  const [step, setStep] = useState<Step>({ name: "email" });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const router = useRouter();
  const { update } = useSession();

  // Al cambiar de paso, el foco va al título para que el lector de pantalla lo anuncie.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    titleRef.current?.focus();
  }, [step.name]);

  async function finish() {
    // La sesión se creó en el servidor: se relee para el header y se re-renderiza la página.
    await update();
    router.refresh();
    onSignedIn?.();
  }

  if (step.name === "email") {
    return (
      <EmailStep
        variant={variant}
        titleRef={titleRef}
        initialEmail={step.email}
        onPassword={(email) => setStep({ name: "password", email })}
        onSignedIn={finish}
        onSent={(email, resendAfterSeconds) =>
          setStep({ name: "code", email, resendAt: Date.now() + resendAfterSeconds * 1000 })
        }
      />
    );
  }
  if (step.name === "password") {
    return (
      <PasswordStep
        variant={variant}
        titleRef={titleRef}
        initialEmail={step.email}
        onBack={(email) => setStep({ name: "email", email })}
        onSignedIn={finish}
      />
    );
  }
  if (step.name === "code") {
    return (
      <CodeStep
        variant={variant}
        key={step.resendAt}
        titleRef={titleRef}
        email={step.email}
        resendAt={step.resendAt}
        onBack={() => setStep({ name: "email", email: step.email })}
        onResent={(resendAfterSeconds) =>
          setStep({ ...step, resendAt: Date.now() + resendAfterSeconds * 1000 })
        }
        onSignedIn={finish}
        onNewAccount={() => setStep({ name: "account", email: step.email })}
      />
    );
  }
  return (
    <AccountStep
      variant={variant}
      titleRef={titleRef}
      email={step.email}
      onRestart={() => setStep({ name: "email" })}
      onCreated={finish}
    />
  );
}

function EmailStep({
  variant,
  titleRef,
  initialEmail = "",
  onPassword,
  onSent,
  onSignedIn,
}: {
  variant: AccessVariant;
  titleRef: TitleRef;
  initialEmail?: string;
  onPassword: (email: string) => void;
  onSignedIn: () => Promise<void>;
  onSent: (email: string, resendAfterSeconds: number) => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [sending, startTransition] = useTransition();
  const [googlePending, startGoogle] = useTransition();
  const pending = sending || googlePending;

  // Entra con Google y, si la cuenta no existe, la crea con sus datos de Google en el mismo paso.
  function handleGoogleCode(code: string) {
    setFieldError(undefined);
    setFormError(undefined);
    startGoogle(async () => {
      const result = await continueWithGoogle(code);
      if (result.ok) {
        await onSignedIn();
        return;
      }
      setFormError(result.message);
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(undefined);
    setFormError(undefined);
    startTransition(async () => {
      const result = await requestAccessCode({ correo: email });
      if (result.ok) onSent(result.email, result.resendAfterSeconds);
      else if (result.field) setFieldError(result.message);
      else setFormError(result.message);
    });
  }

  const dialog = variant === "dialog";

  return (
    <div>
      <StepHeader
        variant={variant}
        titleRef={titleRef}
        title={dialog ? "Ingresa a tu cuenta" : "Ingresa para continuar"}
      >
        Te enviaremos un código de 6 dígitos para iniciar sesión o crear una cuenta.
      </StepHeader>

      <form
        onSubmit={handleSubmit}
        noValidate
        className={dialog ? "mt-5 flex flex-col gap-5" : "mt-6 flex flex-col gap-4"}
      >
        <TextField
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder={dialog ? "tucorreo@ejemplo.com" : "nombre@correo.com"}
          autoFocus={dialog}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (fieldError) setFieldError(undefined);
          }}
          error={fieldError}
          disabled={pending}
        />
        <FormError message={formError} />
        <SubmitButton
          variant={variant}
          pending={sending}
          disabled={pending}
          label="Enviar código"
          pendingLabel="Enviando código…"
        />
      </form>

      {/* Sin client ID de Google configurado no se muestra la opción (igual que en /login). */}
      {env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <>
          <div
            className={cn(
              "flex items-center gap-3 text-sm text-neutral-500",
              dialog ? "my-6" : "my-5",
            )}
          >
            <span className="h-px flex-1 bg-neutral-200" />
            {dialog ? "o" : "o continúa con"}
            <span className="h-px flex-1 bg-neutral-200" />
          </div>
          <GoogleLoginButton
            shape={dialog ? "pill" : "control"}
            onCode={handleGoogleCode}
            onError={(message) => setFormError(message)}
            disabled={pending}
            busy={googlePending}
          />
        </>
      )}
      <p className="mt-5 text-center">
        <button
          type="button"
          onClick={() => onPassword(email.trim())}
          disabled={pending}
          className={`text-sm ${linkClass}`}
        >
          Ingresar con contraseña
        </button>
      </p>
    </div>
  );
}

type LoginErrors = Partial<Record<LoginField, string>>;

/** Acceso con correo y contraseña (Penpot 11). Sin "olvidé mi contraseña" para no sumar pasos. */
function PasswordStep({
  variant,
  titleRef,
  initialEmail,
  onBack,
  onSignedIn,
}: {
  variant: AccessVariant;
  titleRef: TitleRef;
  initialEmail: string;
  onBack: (email: string) => void;
  onSignedIn: () => Promise<void>;
}) {
  const [values, setValues] = useState({ correo: initialEmail, contrasena: "" });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function change(field: LoginField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      const next: LoginErrors = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as LoginField] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await login(parsed.data);
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      await onSignedIn();
    });
  }

  const dialog = variant === "dialog";

  return (
    <div>
      <StepHeader variant={variant} titleRef={titleRef} title="Ingresa a tu cuenta">
        {dialog
          ? "Usa tu correo y contraseña para iniciar sesión."
          : "Usa tu correo y contraseña para continuar con tu reserva."}
      </StepHeader>

      <form
        onSubmit={handleSubmit}
        noValidate
        className={dialog ? "mt-5 flex flex-col gap-5" : "mt-6 flex flex-col gap-4"}
      >
        <TextField
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder={dialog ? "tucorreo@ejemplo.com" : "nombre@correo.com"}
          value={values.correo}
          onChange={(event) => change("correo", event.target.value)}
          error={errors.correo}
          disabled={pending}
        />
        <PasswordField
          label="Contraseña"
          name="password"
          autoComplete="current-password"
          placeholder="Ingresa tu contraseña"
          value={values.contrasena}
          onChange={(event) => change("contrasena", event.target.value)}
          error={errors.contrasena}
          disabled={pending}
        />
        <FormError message={formError} />
        <SubmitButton
          variant={variant}
          pending={pending}
          label="Iniciar sesión"
          pendingLabel="Iniciando sesión…"
          className="mt-1"
        />
      </form>

      <p className="mt-5 text-center">
        <button
          type="button"
          onClick={() => onBack(values.correo.trim())}
          className={`inline-flex items-center gap-1 text-sm ${linkClass}`}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Volver a las opciones de acceso
        </button>
      </p>
    </div>
  );
}

function CodeStep({
  variant,
  titleRef,
  email,
  resendAt,
  onBack,
  onResent,
  onSignedIn,
  onNewAccount,
}: {
  variant: AccessVariant;
  titleRef: TitleRef;
  email: string;
  resendAt: number;
  onBack: () => void;
  onResent: (resendAfterSeconds: number) => void;
  onSignedIn: () => Promise<void>;
  onNewAccount: () => void;
}) {
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [resending, startResend] = useTransition();
  const secondsLeft = useSecondsLeft(resendAt);

  function verify(value: string) {
    setFieldError(undefined);
    setFormError(undefined);
    startTransition(async () => {
      const result = await verifyAccessCode({ correo: email, codigo: value });
      if (!result.ok) {
        if (result.field) setFieldError(result.message);
        else setFormError(result.message);
        if (result.expired) setCode("");
        return;
      }
      if (result.next === "complete-account") onNewAccount();
      else await onSignedIn();
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length < OTP_LENGTH) {
      setFieldError("Ingresa los 6 dígitos del código.");
      return;
    }
    verify(code);
  }

  function resend() {
    setFieldError(undefined);
    setFormError(undefined);
    startResend(async () => {
      const result = await requestAccessCode({ correo: email });
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      setCode("");
      setNotice("Te enviamos un nuevo código.");
      onResent(result.resendAfterSeconds);
    });
  }

  const busy = pending || resending;

  const resendNotice = (
    <>
      <p aria-live="polite" className="text-center text-sm text-neutral-500">
        {secondsLeft > 0 ? (
          `¿No recibiste el código? Reenviar en ${formatCountdown(secondsLeft)}`
        ) : (
          <>
            ¿No recibiste el código?{" "}
            <button type="button" onClick={resend} disabled={busy} className={linkClass}>
              {resending ? "Reenviando…" : "Reenviar código"}
            </button>
          </>
        )}
      </p>
      {notice && secondsLeft > 0 && (
        <p className="mt-1 text-center text-sm text-secondary-600">{notice}</p>
      )}
    </>
  );

  if (variant === "dialog") {
    // Penpot 22: correo bajo el texto, casillas a todo el ancho, reenvío antes del botón.
    return (
      <div>
        <StepHeader variant={variant} titleRef={titleRef} title="Verifica tu correo">
          Ingresa el código de 6 dígitos que enviamos a
          <span className="mt-1 block font-semibold break-all text-neutral-900">{email}</span>
        </StepHeader>

        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col">
          <OtpField
            label="Código de verificación"
            length={OTP_LENGTH}
            value={code}
            onChange={(value) => {
              setCode(value);
              if (fieldError) setFieldError(undefined);
            }}
            onComplete={verify}
            error={fieldError}
            disabled={busy}
            stretch
            autoFocus
          />
          <div className="mt-4">{resendNotice}</div>
          {formError && (
            <div className="mt-4">
              <FormError message={formError} />
            </div>
          )}
          <SubmitButton
            variant={variant}
            pending={pending}
            label="Verificar y continuar"
            pendingLabel="Verificando…"
            disabled={busy}
            className="mt-6"
          />
        </form>

        <p className="mt-6 text-center">
          <button type="button" onClick={onBack} className={`text-[0.9375rem] ${linkClass}`}>
            Cambiar correo
          </button>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 ref={titleRef} tabIndex={-1} className={titleClass}>
        Verifica tu correo
      </h2>
      <p className={textClass}>Enviamos un código de 6 dígitos a tu correo electrónico.</p>
      <p className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-1">
        <span className="text-base font-medium text-neutral-900">{email}</span>
        <button type="button" onClick={onBack} className={`text-sm ${linkClass}`}>
          Cambiar correo
        </button>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-neutral-900">Código de verificación</span>
          <OtpField
            label="Código de verificación"
            length={OTP_LENGTH}
            value={code}
            onChange={(value) => {
              setCode(value);
              if (fieldError) setFieldError(undefined);
            }}
            onComplete={verify}
            error={fieldError}
            disabled={busy}
            align="start"
            autoFocus
          />
        </div>
        <FormError message={formError} />
        <Button type="submit" size="lg" shape="control" disabled={busy} aria-busy={pending}>
          {pending ? "Verificando…" : "Verificar y continuar"}
          {!pending && <ArrowRight aria-hidden="true" className="size-4" />}
        </Button>
      </form>

      <div className="mt-5">{resendNotice}</div>
      <p className="mt-5 text-center">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1 text-sm ${linkClass}`}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Volver a las opciones de acceso
        </button>
      </p>
    </div>
  );
}

function AccountStep({
  variant,
  titleRef,
  email,
  onRestart,
  onCreated,
}: {
  variant: AccessVariant;
  titleRef: TitleRef;
  email: string;
  onRestart: () => void;
  onCreated: () => Promise<void>;
}) {
  const [values, setValues] = useState({ nombres: "", apellidos: "", celular: "" });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CompleteAccountField, string>>>({});
  const [formError, setFormError] = useState<string>();
  const [restart, setRestart] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(field: CompleteAccountField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    startTransition(async () => {
      const result = await completeAccount(values);
      if (result.ok) {
        await onCreated();
        return;
      }
      setFieldErrors(result.fieldErrors ?? {});
      if (!result.fieldErrors) setFormError(result.message);
      setRestart(Boolean(result.restart));
    });
  }

  const dialog = variant === "dialog";
  // En el modal los enlaces se abren en otra pestaña para no perder la búsqueda.
  const legalLinkProps = dialog ? { target: "_blank", rel: "noopener" } : {};

  return (
    <div>
      {dialog ? (
        <StepHeader variant={variant} titleRef={titleRef} title="Crea tu cuenta">
          <span className="text-secondary-600">Correo verificado · {email}</span>
        </StepHeader>
      ) : (
        <>
          <StepHeader variant={variant} titleRef={titleRef} title="Crea tu cuenta">
            Tu correo ya está verificado. Completa tus datos para crear tu cuenta.
          </StepHeader>
          <p className="mt-5 flex items-center gap-2 rounded-control border border-secondary-100 bg-secondary-50 px-3.5 py-3 text-sm text-secondary-700">
            <Check aria-hidden="true" className="size-4 shrink-0" />
            <span>
              {email} · <span className="font-medium">Correo verificado</span>
            </span>
          </p>
        </>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
        <div className={cn("grid gap-4", !dialog && "sm:grid-cols-2")}>
          <TextField
            label="Nombres"
            name="given-name"
            autoComplete="given-name"
            placeholder="Escribe tus nombres"
            value={values.nombres}
            onChange={(event) => change("nombres", event.target.value)}
            error={fieldErrors.nombres}
            disabled={pending}
          />
          <TextField
            label="Apellidos"
            name="family-name"
            autoComplete="family-name"
            placeholder="Escribe tus apellidos"
            value={values.apellidos}
            onChange={(event) => change("apellidos", event.target.value)}
            error={fieldErrors.apellidos}
            disabled={pending}
          />
        </div>
        <TextField
          label="Celular"
          type="tel"
          name="tel-national"
          autoComplete="tel-national"
          inputMode="numeric"
          maxLength={11}
          placeholder="9XX XXX XXX"
          value={values.celular}
          onChange={(event) => change("celular", event.target.value)}
          error={fieldErrors.celular}
          disabled={pending}
          leading={
            <span className="flex items-center gap-2 text-base text-neutral-500">
              {!dialog && <PeruFlag />}
              +51
            </span>
          }
        />
        <p className="text-sm text-neutral-500">
          Al crear tu cuenta, aceptas los{" "}
          <Link href={routes.terms} className={linkClass} {...legalLinkProps}>
            Términos y condiciones
          </Link>{" "}
          y declaras haber leído nuestra{" "}
          <Link href={routes.privacy} className={linkClass} {...legalLinkProps}>
            Política de privacidad
          </Link>
          .
        </p>
        <FormError message={formError} />
        {restart ? (
          <Button
            size="lg"
            shape={dialog ? "pill" : "control"}
            variant="secondary"
            onClick={onRestart}
          >
            Volver a ingresar mi correo
          </Button>
        ) : (
          <SubmitButton
            variant={variant}
            pending={pending}
            label="Crear cuenta y continuar"
            pendingLabel="Creando tu cuenta…"
            className={dialog ? "mt-2" : undefined}
          />
        )}
      </form>
      {!dialog && (
        <p className="mt-5 text-center text-sm text-neutral-500">
          Podrás iniciar sesión con un código enviado a tu correo, sin contraseña.
        </p>
      )}
    </div>
  );
}
