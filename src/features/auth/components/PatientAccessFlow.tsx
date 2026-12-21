"use client";

import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { routes } from "@/shared/config/routes";
import { Button } from "@/shared/ui/Button";
import { OtpField } from "@/shared/ui/OtpField";
import { PasswordField } from "@/shared/ui/PasswordField";
import { TextField } from "@/shared/ui/TextField";
import { login } from "../actions/login";
import { completeAccount, requestAccessCode, verifyAccessCode } from "../actions/patient-access";
import { type LoginField, loginSchema } from "../schemas/login.schema";
import { OTP_LENGTH } from "../schemas/otp.schema";
import type { CompleteAccountField } from "../schemas/patient-access.schema";
import { GoogleButton } from "./GoogleButton";

type Step =
  | { name: "email"; email?: string }
  | { name: "password"; email: string }
  | { name: "code"; email: string; resendAt: number }
  | { name: "account"; email: string };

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

/**
 * Acceso del paciente sin contraseña (Penpot 06 → 07 → 08): correo, código de 6 dígitos y, si el
 * correo no tiene cuenta, sus datos. Al terminar la sesión queda iniciada en el servidor y la página
 * se vuelve a renderizar con ella. Con contraseña (Penpot 11) se entra directo, sin código. Google
 * se habilita en la siguiente fase.
 */
export function PatientAccessFlow() {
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
  }

  if (step.name === "email") {
    return (
      <EmailStep
        titleRef={titleRef}
        initialEmail={step.email}
        onPassword={(email) => setStep({ name: "password", email })}
        onSent={(email, resendAfterSeconds) =>
          setStep({ name: "code", email, resendAt: Date.now() + resendAfterSeconds * 1000 })
        }
      />
    );
  }
  if (step.name === "password") {
    return (
      <PasswordStep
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
      titleRef={titleRef}
      email={step.email}
      onRestart={() => setStep({ name: "email" })}
      onCreated={finish}
    />
  );
}

type TitleRef = React.RefObject<HTMLHeadingElement | null>;

function EmailStep({
  titleRef,
  initialEmail = "",
  onPassword,
  onSent,
}: {
  titleRef: TitleRef;
  initialEmail?: string;
  onPassword: (email: string) => void;
  onSent: (email: string, resendAfterSeconds: number) => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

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

  return (
    <div>
      <h2 ref={titleRef} tabIndex={-1} className={titleClass}>
        Ingresa para continuar
      </h2>
      <p className={textClass}>
        Te enviaremos un código de 6 dígitos para iniciar sesión o crear una cuenta.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <TextField
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@correo.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (fieldError) setFieldError(undefined);
          }}
          error={fieldError}
          disabled={pending}
        />
        <FormError message={formError} />
        <Button type="submit" size="lg" shape="control" disabled={pending} aria-busy={pending}>
          {pending ? "Enviando código…" : "Enviar código"}
          {!pending && <ArrowRight aria-hidden="true" className="size-4" />}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-sm text-neutral-500">
        <span className="h-px flex-1 bg-neutral-200" />o continúa con
        <span className="h-px flex-1 bg-neutral-200" />
      </div>
      {/* Pendiente (siguiente fase): acceso con Google. */}
      <GoogleButton shape="control" disabled />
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
  titleRef,
  initialEmail,
  onBack,
  onSignedIn,
}: {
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

  return (
    <div>
      <h2 ref={titleRef} tabIndex={-1} className={titleClass}>
        Ingresa a tu cuenta
      </h2>
      <p className={textClass}>Usa tu correo y contraseña para continuar con tu reserva.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <TextField
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@correo.com"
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
        <Button
          type="submit"
          size="lg"
          shape="control"
          disabled={pending}
          aria-busy={pending}
          className="mt-1"
        >
          {pending ? "Iniciando sesión…" : "Iniciar sesión"}
          {!pending && <ArrowRight aria-hidden="true" className="size-4" />}
        </Button>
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
  titleRef,
  email,
  resendAt,
  onBack,
  onResent,
  onSignedIn,
  onNewAccount,
}: {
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

      <p aria-live="polite" className="mt-5 text-center text-sm text-neutral-500">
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
  titleRef,
  email,
  onRestart,
  onCreated,
}: {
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

  return (
    <div>
      <h2 ref={titleRef} tabIndex={-1} className={titleClass}>
        Crea tu cuenta
      </h2>
      <p className={textClass}>
        Tu correo ya está verificado. Completa tus datos para crear tu cuenta.
      </p>
      <p className="mt-5 flex items-center gap-2 rounded-control border border-secondary-100 bg-secondary-50 px-3.5 py-3 text-sm text-secondary-700">
        <Check aria-hidden="true" className="size-4 shrink-0" />
        <span>
          {email} · <span className="font-medium">Correo verificado</span>
        </span>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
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
              <PeruFlag />
              +51
            </span>
          }
        />
        <p className="text-sm text-neutral-500">
          Al crear tu cuenta, aceptas los{" "}
          <Link href={routes.terms} className={linkClass}>
            Términos y condiciones
          </Link>{" "}
          y declaras haber leído nuestra{" "}
          <Link href={routes.privacy} className={linkClass}>
            Política de privacidad
          </Link>
          .
        </p>
        <FormError message={formError} />
        {restart ? (
          <Button size="lg" shape="control" variant="secondary" onClick={onRestart}>
            Volver a ingresar mi correo
          </Button>
        ) : (
          <Button type="submit" size="lg" shape="control" disabled={pending} aria-busy={pending}>
            {pending ? "Creando tu cuenta…" : "Crear cuenta y continuar"}
            {!pending && <ArrowRight aria-hidden="true" className="size-4" />}
          </Button>
        )}
      </form>
      <p className="mt-5 text-center text-sm text-neutral-500">
        Podrás iniciar sesión con un código enviado a tu correo, sin contraseña.
      </p>
    </div>
  );
}
