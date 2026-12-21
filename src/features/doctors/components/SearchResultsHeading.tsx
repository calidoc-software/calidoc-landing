"use client";

import { Skeleton } from "@/shared/ui/Skeleton";
import {
  type DoctorSearchQuery,
  doctorResultsTitle,
  doctorSearchSubtitle,
  doctorSearchTitle,
} from "../lib/doctor-search";
import { useSearchFilters } from "./SearchFiltersProvider";

/**
 * Título con el total de resultados (skeleton mientras llega la primera página) y subtítulo con la
 * modalidad y las fechas. "Cambiar búsqueda" abre el modal de filtros (Penpot 17).
 */
export function SearchResultsHeading({
  search,
  total,
  failed = false,
}: {
  search: DoctorSearchQuery;
  /** `null` mientras carga. */
  total: number | null;
  failed?: boolean;
}) {
  const { openFilters } = useSearchFilters();
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-[1.75rem]">
        {total !== null ? (
          doctorResultsTitle(search, total)
        ) : failed ? (
          doctorSearchTitle(search)
        ) : (
          <>
            <span className="sr-only">Buscando especialistas…</span>
            <Skeleton className="my-1 h-8 w-72 max-w-full" />
          </>
        )}
      </h1>
      <p className="text-[0.9375rem] text-neutral-500">
        {doctorSearchSubtitle(search)}
        <span aria-hidden className="mx-1.5">
          ·
        </span>
        <button
          type="button"
          onClick={openFilters}
          aria-haspopup="dialog"
          className="font-semibold text-primary-500 hover:text-primary-400 hover:underline active:text-primary-600"
        >
          Cambiar búsqueda
        </button>
      </p>
    </div>
  );
}
