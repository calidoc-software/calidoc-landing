"use client";

import { Calendar, SlidersHorizontal } from "lucide-react";
import { AVAILABILITY_OPTIONS, type Availability } from "../lib/availability";
import { type FilterOption, FilterSelect } from "./FilterSelect";
import { useSearchFilters } from "./SearchFiltersProvider";

const AVAILABILITY_CHOICES: FilterOption[] = Object.entries(AVAILABILITY_OPTIONS).map(
  ([value, label]) => ({ value, label }),
);

/**
 * Filtros rápidos bajo el título (Penpot 01): cada cambio navega de inmediato. "Más filtros" abre el
 * modal con todos. El departamento se oculta en virtual, donde la API no lo aplica.
 */
export function SearchFilterBar() {
  const { filters, search, departments, applyFilters, openFilters } = useSearchFilters();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <FilterSelect
        variant="chip"
        label="Disponibilidad"
        icon={Calendar}
        value={filters.availability}
        options={AVAILABILITY_CHOICES}
        onChange={(availability) =>
          applyFilters({ ...filters, availability: availability as Availability })
        }
      />
      {filters.modality !== "virtual" && (
        <FilterSelect
          variant="chip"
          label="Departamento"
          display={search.city ? `Departamento: ${search.city.name}` : "Todos los departamentos"}
          value={filters.department}
          options={[{ value: "", label: "Todos los departamentos" }, ...departments]}
          searchPlaceholder="Buscar departamento"
          onChange={(department) => applyFilters({ ...filters, department })}
        />
      )}
      <button
        type="button"
        onClick={openFilters}
        className="flex h-10 items-center gap-2 rounded-control border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-900 transition-colors duration-200 hover:border-neutral-400"
      >
        <SlidersHorizontal aria-hidden="true" className="size-4.5 text-neutral-500" />
        Más filtros
      </button>
    </div>
  );
}
