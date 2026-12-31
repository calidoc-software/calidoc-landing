"use client";

import { SearchX } from "lucide-react";
import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { Button } from "@/shared/ui/Button";
import { type DoctorSearchOptions, useDoctorSearch } from "../hooks/use-doctor-search";
import { type DoctorSearchQuery, doctorSearchKey, SEARCH_QUERY_PARAMS } from "../lib/doctor-search";
import { mapPinsOf } from "../lib/map-pins";
import type { DoctorPage } from "../types";
import { DoctorCard, DoctorCardSkeleton } from "./DoctorCard";
import { DoctorsMap } from "./DoctorsMap";
import { ScheduleDialog, type ScheduleTarget } from "./ScheduleDialog";
import { SearchFilterBar } from "./SearchFilterBar";
import { useSearchFilters } from "./SearchFiltersProvider";
import { SearchResultsHeading } from "./SearchResultsHeading";

// Se empieza a pedir la siguiente página un poco antes de llegar al final de la lista.
const PREFETCH_MARGIN = "600px 0px";
const SKELETON_KEYS = ["first", "second", "third"];
// El mapa solo se monta desde lg (columna derecha): en móvil no se descargan MapLibre ni teselas.
const MAP_QUERY = "(min-width: 64rem)";

/**
 * Resultados de la búsqueda del contexto: título con el total y listado con scroll infinito. Un
 * cambio de filtros reinicia el listado (`key`).
 *
 * `firstPage` es la página 1 que pide el servidor para la búsqueda del path. Mientras llega se
 * muestran skeletons (streaming: el resto de la página ya está visible) y queda en el HTML estático.
 * Con filtros de query no sirve: el listado se pide desde el navegador.
 */
export function DoctorResults({ firstPage }: { firstPage?: Promise<DoctorPage> }) {
  const { search, isPathSearch, isStatic } = useSearchFilters();
  const key = doctorSearchKey(search);
  if (!firstPage || !isPathSearch) return <ResultsList key={key} search={search} />;
  const prefetched = (
    <Suspense key={key} fallback={<ResultsList search={search} idle />}>
      <PrefetchedResults search={search} firstPage={firstPage} />
    </Suspense>
  );
  if (!isStatic) return prefetched;

  // HTML estático: es el mismo para cualquier query. Si la URL trae filtros, esta lista no es la
  // que se va a ver (el navegador pedirá la filtrada), así que el script muestra skeletons desde el
  // primer pintado en vez de la lista sin filtrar. Corre antes de pintar porque va antes de la
  // lista; sin JS no corre y se ve la lista del path. Al cargar React todo esto se reemplaza.
  return (
    <div>
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: script fijo, sin datos del usuario.
        dangerouslySetInnerHTML={{ __html: FILTERED_FLAG_SCRIPT }}
      />
      <div className="in-data-filtered:hidden">{prefetched}</div>
      <div className="hidden in-data-filtered:block">
        <ResultsList search={search} idle />
      </div>
    </div>
  );
}

// Marca el contenedor (`data-filtered`) si la URL trae algún filtro de query.
const FILTERED_FLAG_SCRIPT = `(function(){var q=new URLSearchParams(location.search);if(${JSON.stringify(SEARCH_QUERY_PARAMS)}.some(function(k){return q.get(k)}))document.currentScript.parentElement.setAttribute("data-filtered","")})()`;

function PrefetchedResults({
  search,
  firstPage,
}: {
  search: DoctorSearchQuery;
  firstPage: Promise<DoctorPage>;
}) {
  // Si el servidor no pudo pedirla, `use` lanza el error y la página no se guarda en caché
  // (ver page.tsx).
  return <ResultsList search={search} initialPage={use(firstPage)} />;
}

function ResultsList({ search, ...options }: { search: DoctorSearchQuery } & DoctorSearchOptions) {
  const {
    doctors,
    totalCount,
    status,
    hasMore,
    summaries,
    summaryOf,
    loadMore,
    retry,
    retrySummary,
  } = useDoctorSearch(search, options);
  // Mientras espera la página 1 del servidor no se monta el mapa: se montaría dos veces.
  const showMap = useMediaQuery(MAP_QUERY) && !options.idle;
  const listRef = useRef<HTMLUListElement>(null);
  const { pending } = useSearchFilters();
  // Una sola card abierta a la vez (en el paso 3 también la abre un pin del mapa).
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<ScheduleTarget | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const canLoadMore = status === "ready" && hasMore;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !canLoadMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: PREFETCH_MARGIN },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canLoadMore, loadMore]);

  const firstLoad = doctors.length === 0;
  const pins = useMemo(() => mapPinsOf(doctors, summaries), [doctors, summaries]);
  const summariesPending = doctors.some((doctor) => summaries[doctor.id] === undefined);
  const mapNote =
    search.modality === "virtual"
      ? "Las consultas virtuales no tienen consultorio en el mapa."
      : status === "ready" && doctors.length > 0 && !summariesPending && pins.length === 0
        ? "Estos especialistas no tienen consultorios con ubicación en el mapa."
        : null;

  // Clic en un pin: abre la card de su doctor y la trae a la vista.
  const selectFromMap = useCallback((doctorId: string) => {
    setExpandedId(doctorId);
    const card = listRef.current?.querySelector(`[data-doctor-id="${CSS.escape(doctorId)}"]`);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }, []);

  return (
    <>
      <SearchResultsHeading
        search={search}
        total={totalCount}
        failed={status === "error" && totalCount === null}
      />

      <div className="mt-5">
        <SearchFilterBar />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
        <section
          aria-label="Especialistas"
          aria-busy={status === "loading" || pending}
          // Mientras llega la búsqueda nueva, los resultados anteriores se atenúan.
          className={
            pending ? "min-w-0 opacity-50 transition-opacity" : "min-w-0 transition-opacity"
          }
        >
          {doctors.length > 0 && (
            <ul ref={listRef} className="flex flex-col gap-3">
              {doctors.map((doctor) => (
                // scroll-mt: deja la card visible bajo el header fijo al traerla desde el mapa.
                <li key={doctor.id} data-doctor-id={doctor.id} className="scroll-mt-24">
                  <DoctorCard
                    doctor={doctor}
                    summary={summaryOf(doctor.id)}
                    expanded={expandedId === doctor.id}
                    onToggle={() =>
                      setExpandedId((current) => (current === doctor.id ? null : doctor.id))
                    }
                    onRetrySummary={() => retrySummary(doctor.id)}
                    onOpenSchedule={(locationId, slotIso) => {
                      const summary = summaryOf(doctor.id);
                      if (summary && summary !== "error") {
                        setSchedule({ doctor, summary, locationId, slotIso });
                      }
                    }}
                  />
                </li>
              ))}
            </ul>
          )}

          {status === "loading" && (
            <div className={firstLoad ? "flex flex-col gap-3" : "mt-3 flex flex-col gap-3"}>
              {SKELETON_KEYS.slice(0, firstLoad ? 3 : 2).map((key) => (
                <DoctorCardSkeleton key={key} />
              ))}
            </div>
          )}

          {status === "error" && (
            <div
              role="alert"
              className={
                firstLoad
                  ? "flex flex-col items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-6"
                  : "mt-3 flex items-center justify-between gap-3 rounded-xl bg-white p-4"
              }
            >
              <p className="text-sm text-neutral-700">
                {firstLoad
                  ? "No pudimos cargar los especialistas. Revisa tu conexión e intenta de nuevo."
                  : "No pudimos cargar más especialistas."}
              </p>
              <Button variant="secondary" onClick={retry}>
                Reintentar
              </Button>
            </div>
          )}

          {status === "ready" && totalCount === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-6 py-10 text-center">
              <SearchX aria-hidden="true" className="size-8 text-tertiary-600" />
              <p className="text-base font-semibold text-neutral-900">
                No encontramos especialistas para esta búsqueda
              </p>
              <p className="max-w-sm text-sm text-neutral-500">
                Prueba con otras fechas o cambia la especialidad o el departamento.
              </p>
            </div>
          )}

          {status === "ready" && !hasMore && doctors.length > 0 && (
            <p className="mt-4 text-center text-sm text-neutral-500">
              Estos son todos los especialistas de tu búsqueda.
            </p>
          )}

          <div ref={sentinelRef} aria-hidden="true" />
        </section>

        <div className="sticky top-24 hidden h-[calc(100svh-8rem)] self-start lg:block">
          {showMap && (
            <DoctorsMap
              pins={pins}
              activeDoctorId={expandedId}
              onSelectDoctor={selectFromMap}
              note={mapNote}
            />
          )}
        </div>
      </div>

      {schedule && <ScheduleDialog {...schedule} onClose={() => setSchedule(null)} />}
    </>
  );
}
