"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import {
  applySearchQuery,
  canonicalSearchHref,
  type DoctorSearchQuery,
  doctorSearchHref,
  doctorSearchKey,
  filtersOf,
  type SearchFilters,
} from "../lib/doctor-search";
import type { Department } from "../types";
import type { FilterOption } from "./FilterSelect";
import { SearchFiltersDialog } from "./SearchFiltersDialog";

type SearchFiltersContextValue = {
  search: DoctorSearchQuery;
  /**
   * La búsqueda es la del path, sin filtros de query: es la que renderizó el servidor, así que el
   * listado puede usar la página 1 que trae el HTML.
   */
  isPathSearch: boolean;
  /**
   * Render del HTML estático (fallback del `<Suspense>`): aún no se leyó la query. Desaparece al
   * cargar el JS, cuando lo reemplaza `<SearchFiltersProvider>`.
   */
  isStatic: boolean;
  filters: SearchFilters;
  specialties: FilterOption[];
  departments: FilterOption[];
  /** Abre el modal de filtros (píldora del header, "Cambiar búsqueda", "Más filtros"). */
  openFilters: () => void;
  /** Navega a los resultados con esos filtros: la URL es la fuente de verdad de la búsqueda. */
  applyFilters: (filters: SearchFilters) => void;
  /** Mientras llega la nueva búsqueda. */
  pending: boolean;
};

const SearchFiltersContext = createContext<SearchFiltersContextValue | null>(null);

export function useSearchFilters() {
  const context = use(SearchFiltersContext);
  if (!context) throw new Error("useSearchFilters debe usarse dentro de <SearchFiltersProvider>.");
  return context;
}

type SearchFiltersProviderProps = {
  /** Búsqueda del path (`resolveSearchPath`), resuelta en el servidor. */
  base: DoctorSearchQuery;
  specialties: FilterOption[];
  departments: Department[];
  children: ReactNode;
};

function FiltersContext({
  base,
  search,
  isStatic,
  specialties,
  departments,
  children,
}: Omit<SearchFiltersProviderProps, "departments"> & {
  search: DoctorSearchQuery;
  isStatic: boolean;
  departments: FilterOption[];
}) {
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
      value={{
        search,
        isPathSearch: doctorSearchKey(search) === doctorSearchKey(base),
        isStatic,
        filters,
        specialties,
        departments,
        openFilters,
        applyFilters,
        pending,
      }}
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

const toOptions = (departments: Department[]): FilterOption[] =>
  departments.map(({ slug, name }) => ({ value: slug, label: name }));

/**
 * Búsqueda completa: la del path más los filtros de la query, que se leen en el navegador. Si la URL
 * no es la canónica (p. ej. el hero envió el formulario antes de cargar el JS), la reemplaza.
 *
 * Lee `useSearchParams()`: en una página estática eso se renderiza solo en el navegador, así que va
 * dentro de un `<Suspense>` cuyo fallback es `<StaticSearchFiltersProvider>` con el mismo contenido.
 */
export function SearchFiltersProvider({ base, departments, ...props }: SearchFiltersProviderProps) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const search = useMemo(
    () => applySearchQuery(base, params, departments),
    [base, params, departments],
  );
  const options = useMemo(() => toOptions(departments), [departments]);
  const canonical = canonicalSearchHref(pathname, params);

  useEffect(() => {
    if (canonical) router.replace(canonical);
  }, [canonical, router]);

  return (
    <FiltersContext base={base} search={search} isStatic={false} departments={options} {...props} />
  );
}

/**
 * Búsqueda solo con el path (filtros de query por defecto): es la que queda en el HTML estático,
 * con la página 1 de doctores, mientras el navegador no lea la query.
 */
export function StaticSearchFiltersProvider({
  base,
  departments,
  ...props
}: SearchFiltersProviderProps) {
  return (
    <FiltersContext
      base={base}
      search={base}
      isStatic
      departments={toOptions(departments)}
      {...props}
    />
  );
}
