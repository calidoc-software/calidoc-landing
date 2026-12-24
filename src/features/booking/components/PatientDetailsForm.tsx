"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useId, useState, useTransition } from "react";
import { routes } from "@/shared/config/routes";
import { revokeSession } from "@/shared/lib/auth/logout";
import { Avatar, type AvatarPerson } from "@/shared/ui/Avatar";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { Radio } from "@/shared/ui/Radio";
import { TextField } from "@/shared/ui/TextField";
import { savePatientDetails } from "../actions/save-patient-details";
import type { PatientDetailsField, PatientDetailsInput } from "../schemas/patient-details.schema";

/** Qué se reserva: doctor, sede y horario, y la cita si ya se creó (al volver desde el pago). */
export type BookingSelection = {
  doctorId: string;
  locationId: string;
  slotIso: string;
  appointmentId?: string;
};

type PatientDetailsFormProps = {
  /** Cuenta con sesión: nombre, correo y foto (si no tiene foto, se muestran sus iniciales). */
  account: AvatarPerson & { email: string };
  initial: PatientDetailsInput;
  booking: BookingSelection;
  /** A dónde ir para elegir otro horario si este ya no se puede reservar. */
  slotsHref: string;
};

/** URL del paso de pago de una cita ya reservada. */
export function paymentHref(booking: BookingSelection, appointmentId: string) {
  const query = new URLSearchParams({
    sede: booking.locationId,
    horario: booking.slotIso,
    cita: appointmentId,
  });
  return `${routes.booking}/${encodeURIComponent(booking.doctorId)}/pago?${query}`;
}

const linkClass =
  "text-sm font-medium text-primary-500 transition-colors hover:text-primary-400 hover:underline active:text-primary-600";

/**
 * Datos del paciente con sesión (Penpot 09): la cuenta, para quién es la cita y sus datos,
 * prellenados desde su perfil (o desde la cita, si volvió del pago). "Continuar al pago" reserva el
 * horario la primera vez y, al volver, solo actualiza los datos de esa cita. "Para otra persona"
 * queda pendiente.
 */
export function PatientDetailsForm({
  account,
  initial,
  booking,
  slotsHref,
}: PatientDetailsFormProps) {
  const id = useId();
  const router = useRouter();
  const [values, setValues] = useState<PatientDetailsInput>(initial);
  const [errors, setErrors] = useState<Partial<Record<PatientDetailsField, string>>>({});
  const [formError, setFormError] = useState<string>();
  const [blocked, setBlocked] = useState(false);
  const [changing, startChange] = useTransition();
  const [saving, startSave] = useTransition();
  const hasAppointment = Boolean(booking.appointmentId);

  function change(field: PatientDetailsField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    startSave(async () => {
      const result = await savePatientDetails({ ...values, ...booking });
      if (result.ok) {
        router.push(paymentHref(booking, result.appointmentId));
        return;
      }
      setErrors(result.fieldErrors ?? {});
      setFormError(result.message);
      if (result.slotUnavailable || result.expired) setBlocked(true);
      if (result.signedOut) router.refresh();
    });
  }

  function changeAccount() {
    startChange(async () => {
      await revokeSession();
      await signOut({ redirect: false });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-control border border-neutral-200 bg-neutral-50 px-4 py-3">
        <Avatar user={account} className="size-13 text-base" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9375rem] font-semibold text-neutral-900">
            {account.firstName} {account.lastName}
          </p>
          <p className="truncate text-sm text-neutral-500">{account.email}</p>
        </div>
        {/* Con la cita ya reservada no se cambia de cuenta: la reserva es de esta. */}
        {!hasAppointment && (
          <button type="button" onClick={changeAccount} disabled={changing} className={linkClass}>
            {changing ? "Cerrando sesión…" : "Cambiar cuenta"}
          </button>
        )}
      </div>

      <fieldset>
        <legend className="mb-2.5 text-xl font-semibold text-neutral-900">
          ¿Para quién es la cita?
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {/* biome-ignore lint/a11y/noLabelWithoutControl: el control es <Radio>, un input nativo. */}
          <label className="flex cursor-pointer items-center gap-3 rounded-control border border-primary-500 bg-primary-50 px-4 py-3.5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary-500/30">
            <Radio name={`${id}-paciente`} value="yo" defaultChecked />
            <span className="text-[0.9375rem] font-medium text-primary-600">Para mí</span>
          </label>
          {/* Pendiente: aún no hay endpoints para agendar la cita de otra persona. */}
          {/* biome-ignore lint/a11y/noLabelWithoutControl: el control es <Radio>, un input nativo. */}
          <label className="flex cursor-not-allowed items-center gap-3 rounded-control border border-neutral-200 bg-white px-4 py-3.5 opacity-60">
            <Radio name={`${id}-paciente`} value="otra" disabled />
            <span className="text-[0.9375rem] text-neutral-900">Para otra persona</span>
            <span className="ml-auto rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-500">
              Próximamente
            </span>
          </label>
        </div>
      </fieldset>

      <form noValidate className="flex flex-col gap-3" onSubmit={handleSubmit}>
        <h3 className="text-lg font-semibold text-neutral-900">Tus datos personales</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Nombres"
            autoComplete="given-name"
            value={values.nombres}
            onChange={(event) => change("nombres", event.target.value)}
            error={errors.nombres}
            disabled={saving}
          />
          <TextField
            label="Apellidos"
            autoComplete="family-name"
            value={values.apellidos}
            onChange={(event) => change("apellidos", event.target.value)}
            error={errors.apellidos}
            disabled={saving}
          />
        </div>
        <TextField
          label="Celular de contacto"
          type="tel"
          autoComplete="tel-national"
          inputMode="numeric"
          maxLength={11}
          placeholder="9XX XXX XXX"
          value={values.celular}
          onChange={(event) => change("celular", event.target.value)}
          error={errors.celular}
          disabled={saving}
          leading={<span className="text-base text-neutral-500">+51</span>}
          leadingPadding="pl-13"
        />
        {formError && (
          <p
            role="alert"
            className="mt-1 rounded-control bg-error/10 px-3.5 py-2.5 text-sm font-medium text-error-600"
          >
            {formError}
          </p>
        )}
        {blocked ? (
          <ButtonLink
            href={slotsHref}
            size="lg"
            shape="control"
            variant="secondary"
            className="mt-4"
          >
            Elegir otro horario
          </ButtonLink>
        ) : (
          <Button
            type="submit"
            size="lg"
            shape="control"
            disabled={saving}
            aria-busy={saving}
            className="mt-4"
          >
            {saving ? "Reservando tu cita…" : "Continuar al pago"}
            {!saving && <ArrowRight aria-hidden="true" className="size-4" />}
          </Button>
        )}
      </form>
    </div>
  );
}
