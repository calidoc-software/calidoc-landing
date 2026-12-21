"use client";

import { useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useState, useTransition } from "react";
import {
  type DoctorSearchQuery,
  doctorSearchHref,
  filtersOf,
  type SearchFilters,
} from "../lib/doctor-search";
import type { FilterOption } from "./FilterSelect";
import { SearchFiltersDialog } from "./SearchFiltersDialog";

type SearchFiltersContextValue = {
  search: DoctorSearchQuery;
  filters: SearchFilters;
  specialties: FilterOption[];
  departments: FilterOption[];
  /** Abre el modal de filtros (píldora del header, "Cambiar búsqueda", "Más filtros"). */
  openFilters: () => void;
  /** Navega a los resultados con esos filtros: la URL es la fuente de verdad de la búsqueda. */
  applyFilters: (filters: SearchFilters) => void;
  /** Mientras llega la nueva búsqueda del servidor. */
  pending: boolean;
};

const SearchFiltersContext = createContext<SearchFiltersContextValue | null>(null);

export function useSearchFilters() {
  const context = use(SearchFiltersContext);
  if (!context) throw new Error("useSearchFilters debe usarse dentro de <SearchFiltersProvider>.");
  return context;
}

type SearchFiltersProviderProps = {
  search: DoctorSearchQuery;
  specialties: FilterOption[];
  departments: FilterOption[];
  children: ReactNode;
};

export function SearchFiltersProvider({
  search,
  specialties,
  departments,
  children,
}: SearchFiltersProviderProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  // Cada apertura monta el modal de nuevo: el borrador parte de la búsqueda actual.
  const [dialogKey, setDialogKey] = useState(0);
  const filters = filtersOf(search);

  function applyFilters(next: SearchFilters) {
    startTransition(() => router.push(doctorSearchHref(next)));
  }

  function openFilters() {
    setDialogKey((key) => key + 1);
    setDialogOpen(true);
  }

  return (
    <SearchFiltersContext
      value={{ search, filters, specialties, departments, openFilters, applyFilters, pending }}
    >
      {children}
      <SearchFiltersDialog
        key={dialogKey}
        open={dialogOpen}
        initial={filters}
        specialties={specialties}
        departments={departments}
        onClose={() => setDialogOpen(false)}
        onApply={(next) => {
          setDialogOpen(false);
          applyFilters(next);
        }}
      />
    </SearchFiltersContext>
  );
}
