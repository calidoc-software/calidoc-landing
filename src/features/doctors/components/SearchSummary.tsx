"use client";

import { ChevronDown } from "lucide-react";
import { Fragment } from "react";
import { searchSummaryParts } from "../lib/doctor-search";
import { useSearchFilters } from "./SearchFiltersProvider";

/** Resumen de la búsqueda en el header ("Dermatología | Lima, Perú | Presencial"); abre los filtros. */
export function SearchSummary() {
  const { search, openFilters } = useSearchFilters();
  const parts = searchSummaryParts(search);

  return (
    <button
      type="button"
      onClick={openFilters}
      aria-haspopup="dialog"
      aria-label={`Cambiar búsqueda: ${parts.join(", ")}`}
      className="flex h-11 w-full max-w-xl items-center gap-4 rounded-xl border border-neutral-200 bg-neutral-50 pr-3 pl-5 text-base font-medium text-neutral-900 transition-colors duration-200 hover:border-neutral-300 hover:bg-white"
    >
      <span className="flex min-w-0 flex-1 items-center gap-4">
        {parts.map((part, index) => (
          <Fragment key={part}>
            {index > 0 && <span aria-hidden className="h-5 w-px shrink-0 bg-neutral-300" />}
            <span className="truncate">{part}</span>
          </Fragment>
        ))}
      </span>
      <ChevronDown aria-hidden size={18} className="shrink-0 text-neutral-500" />
    </button>
  );
}
