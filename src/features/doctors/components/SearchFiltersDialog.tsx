"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { Button } from "@/shared/ui/Button";
import { AVAILABILITY_OPTIONS, type Availability } from "../lib/availability";
import {
  GENDERS,
  type Gender,
  MODALITIES,
  type Modality,
  type SearchFilters,
} from "../lib/doctor-search";
import { type FilterOption, FilterSelect } from "./FilterSelect";

const AVAILABILITY_CHOICES: FilterOption[] = Object.entries(AVAILABILITY_OPTIONS).map(
  ([value, label]) => ({ value, label }),
);

type SegmentedOption<T extends string> = { value: T; label: string };

/** Grupo de opciones excluyentes con aspecto de botones (tipo de consulta, género). */
function SegmentedField<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-neutral-900">{legend}</legend>
      <div className="grid grid-cols-3 gap-3">
        {options.map((option) => (
          <label
            key={option.value || "none"}
            className={cn(
              "flex h-11 cursor-pointer items-center justify-center rounded-field border px-2 text-center text-sm transition-colors duration-200 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary-500/30",
              option.value === value
                ? "border-primary-500 bg-primary-50 font-semibold text-primary-600"
                : "border-neutral-300 bg-white font-medium text-neutral-900 hover:border-neutral-400",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type SearchFiltersDialogProps = {
  open: boolean;
  initial: SearchFilters;
  specialties: FilterOption[];
  departments: FilterOption[];
  onClose: () => void;
  onApply: (filters: SearchFilters) => void;
};

/** Modal "Filtros de búsqueda" (Penpot 17). Los cambios son un borrador hasta "Ver resultados". */
export function SearchFiltersDialog({
  open,
  initial,
  specialties,
  departments,
  onClose,
  onApply,
}: SearchFiltersDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(initial);
  const id = useId();
  const virtual = draft.modality === "virtual";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const update = (patch: Partial<SearchFilters>) =>
    setDraft((current) => ({ ...current, ...patch }));

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: el clic es solo sobre el fondo; Escape cubre el teclado.
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onClose={onClose}
      onCancel={onClose}
      // Clic en el fondo (fuera del contenido) cierra sin aplicar. Con teclado, Escape (nativo).
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto w-[min(35rem,calc(100vw-2rem))] overflow-visible rounded-2xl border border-neutral-200 bg-white p-0 text-neutral-900 shadow-raised backdrop:bg-neutral-900/40"
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault();
          onApply(draft);
        }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-7 pt-6 pb-5">
          <div>
            <h2 id={`${id}-title`} className="text-2xl">
              Filtros de búsqueda
            </h2>
            <p id={`${id}-description`} className="mt-1.5 text-sm text-neutral-500">
              Ajusta tu búsqueda para encontrar al especialista ideal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar filtros"
            className="grid size-9 shrink-0 place-items-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <div className="flex flex-col gap-5 px-7 py-6">
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-specialty`} className="text-sm font-medium text-neutral-900">
              Especialidad
            </label>
            <FilterSelect
              id={`${id}-specialty`}
              variant="field"
              label="Especialidad"
              value={draft.specialty}
              options={[{ value: "", label: "Todas las especialidades" }, ...specialties]}
              searchPlaceholder="Buscar especialidad"
              onChange={(specialty) => update({ specialty })}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor={`${id}-department`} className="text-sm font-medium text-neutral-900">
                Departamento
              </label>
              <FilterSelect
                id={`${id}-department`}
                variant="field"
                label="Departamento"
                value={virtual ? "" : draft.department}
                display={virtual ? "No aplica en virtual" : undefined}
                disabled={virtual}
                options={[{ value: "", label: "Todos los departamentos" }, ...departments]}
                searchPlaceholder="Buscar departamento"
                onChange={(department) => update({ department })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor={`${id}-availability`}
                className="text-sm font-medium text-neutral-900"
              >
                Disponibilidad
              </label>
              <FilterSelect
                id={`${id}-availability`}
                variant="field"
                label="Disponibilidad"
                value={draft.availability}
                options={AVAILABILITY_CHOICES}
                onChange={(availability) => update({ availability: availability as Availability })}
              />
            </div>
          </div>

          <SegmentedField<Modality>
            legend="Tipo de consulta"
            name={`${id}-modality`}
            value={draft.modality}
            options={Object.entries(MODALITIES).map(([value, label]) => ({
              value: value as Modality,
              label,
            }))}
            onChange={(modality) => update({ modality })}
          />

          <SegmentedField<Gender | "">
            legend="Género del especialista"
            name={`${id}-gender`}
            value={draft.gender}
            options={[
              { value: "", label: "Sin preferencia" },
              ...Object.entries(GENDERS).map(([value, label]) => ({
                value: value as Gender,
                label,
              })),
            ]}
            onChange={(gender) => update({ gender })}
          />
        </div>

        <footer className="grid grid-cols-[1fr_2fr] gap-4 border-t border-neutral-200 px-7 py-6">
          <Button variant="secondary" size="lg" shape="control" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="lg" shape="control">
            Ver resultados
          </Button>
        </footer>
      </form>
    </dialog>
  );
}
