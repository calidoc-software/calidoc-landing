"use client";

import { LayoutGrid, MapPin, Search, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { routes } from "@/shared/config/routes";
import { cn } from "@/shared/lib/utils/cn";
import { Button } from "@/shared/ui/Button";
import { doctorSearchHref } from "../lib/doctor-search";
import { SearchCombobox, type SearchOption } from "./SearchCombobox";

export type { SearchOption };

type DoctorSearchProps = {
  specialties: SearchOption[];
  /** Departamentos del Perú (`getDepartments`) por slug: la ciudad del buscador. */
  cities: SearchOption[];
};

const modalities = [
  { value: "virtual", label: "Virtual", icon: Video },
  { value: "presencial", label: "Presencial", icon: MapPin },
] as const;

type Modality = (typeof modalities)[number]["value"];

export function DoctorSearch({ specialties, cities }: DoctorSearchProps) {
  const [modality, setModality] = useState<Modality>("virtual");
  const inPerson = modality === "presencial";
  const router = useRouter();

  // Arma la URL de resultados con lo elegido: especialidad y ciudad en el path, modalidad en query.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    router.push(
      doctorSearchHref({
        specialty: value("especialidad"),
        modality,
        // El campo de ciudad está deshabilitado en virtual: no llega en el FormData.
        department: value("departamento"),
      }),
    );
  }

  return (
    <search>
      <form
        // Sin JS el formulario envía la query y el servidor redirige a la URL con path.
        action={routes.specialists}
        method="get"
        onSubmit={handleSubmit}
        aria-label="Buscar"
        className="relative flex flex-col drop-shadow-[0_12px_28px_rgb(2_25_44/0.10)]"
      >
        <div
          className={cn(
            "flex flex-col gap-4 border border-neutral-200 bg-white p-5 transition-[border-radius,border-color] duration-300 focus-within:border-neutral-300 lg:flex-row lg:items-center lg:gap-4 lg:py-3 lg:pr-3 lg:pl-5 lg:[--search-list-gap:1.6875rem]",
            inPerson
              ? "rounded-t-[1.25rem] rounded-b-none border-b-neutral-200"
              : "rounded-[1.25rem]",
          )}
        >
          <SearchCombobox
            name="especialidad"
            label="Especialidad"
            placeholder="Busca tu especialidad"
            emptyText="No encontramos esa especialidad."
            icon={LayoutGrid}
            options={specialties}
          />

          <span aria-hidden className="hidden h-8 w-px bg-neutral-200 lg:block" />

          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-xs font-semibold text-neutral-500">Modalidad</legend>
            <div className="flex gap-2">
              {modalities.map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="modalidad"
                    value={option.value}
                    checked={modality === option.value}
                    onChange={() => setModality(option.value)}
                    className="peer sr-only"
                  />
                  <span className="flex h-9 items-center gap-2 rounded-full border border-neutral-200 px-4 text-sm font-medium text-neutral-500 transition-colors duration-200 hover:border-neutral-300 peer-checked:border-neutral-300 peer-checked:bg-neutral-100 peer-checked:font-semibold peer-checked:text-neutral-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-500">
                    <option.icon size={16} aria-hidden />
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Button type="submit" className="lg:ml-1">
            <Search size={18} />
            Buscar
          </Button>
        </div>

        <div
          inert={!inPerson}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out lg:absolute lg:inset-x-0 lg:top-full",
            inPerson
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 lg:pointer-events-none",
          )}
        >
          <div className={cn("min-h-0", inPerson ? "overflow-visible" : "overflow-hidden")}>
            <div className="rounded-b-[1.25rem] border border-t-0 border-neutral-200 bg-white px-5 py-4 [--search-list-gap:1.9375rem]">
              <SearchCombobox
                name="departamento"
                label="Ciudad"
                placeholder="Busca tu ciudad"
                emptyText="No encontramos esa ciudad."
                icon={MapPin}
                options={cities}
                enabled={inPerson}
              />
            </div>
          </div>
        </div>
      </form>
    </search>
  );
}
