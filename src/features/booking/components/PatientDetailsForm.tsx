"use client";

import { ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useId, useState, useTransition } from "react";
import { revokeSession } from "@/shared/lib/auth/logout";
import { Button } from "@/shared/ui/Button";
import { Radio } from "@/shared/ui/Radio";
import { TextField } from "@/shared/ui/TextField";
import type { PatientDetailsField, PatientDetailsInput } from "../schemas/patient-details.schema";

type PatientDetailsFormProps = {
  account: { name: string; email: string };
  initial: PatientDetailsInput;
};

const linkClass =
  "text-sm font-medium text-primary-500 transition-colors hover:text-primary-400 hover:underline active:text-primary-600";

/**
 * Datos del paciente con sesión (Penpot 09): la cuenta, para quién es la cita y sus datos,
 * prellenados desde su perfil. "Para otra persona" y "Continuar al pago" quedan pendientes: aún no
 * hay endpoints para la cita de un tercero ni para el pago.
 */
export function PatientDetailsForm({ account, initial }: PatientDetailsFormProps) {
  const id = useId();
  const router = useRouter();
  const [values, setValues] = useState<PatientDetailsInput>(initial);
  const [changing, startChange] = useTransition();

  function change(field: PatientDetailsField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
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
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary-50 text-secondary-600">
          <Check aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9375rem] font-medium text-neutral-900">{account.name}</p>
          <p className="truncate text-sm text-neutral-500">{account.email}</p>
        </div>
        <button type="button" onClick={changeAccount} disabled={changing} className={linkClass}>
          {changing ? "Cerrando sesión…" : "Cambiar cuenta"}
        </button>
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

      <form noValidate className="flex flex-col gap-3" onSubmit={(event) => event.preventDefault()}>
        <h3 className="text-lg font-semibold text-neutral-900">Tus datos personales</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Nombres"
            autoComplete="given-name"
            value={values.nombres}
            onChange={(event) => change("nombres", event.target.value)}
          />
          <TextField
            label="Apellidos"
            autoComplete="family-name"
            value={values.apellidos}
            onChange={(event) => change("apellidos", event.target.value)}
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
          leading={<span className="text-base text-neutral-500">+51</span>}
          leadingPadding="pl-13"
        />
        {/* Pendiente (siguiente paso): validar con patientDetailsSchema y continuar al pago. */}
        <Button type="submit" size="lg" shape="control" disabled className="mt-4">
          Continuar al pago
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </form>
    </div>
  );
}
