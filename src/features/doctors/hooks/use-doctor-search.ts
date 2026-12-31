"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDoctorSummaries, searchDoctors } from "../api/public-doctors";
import type { DoctorSearchQuery } from "../lib/doctor-search";
import type { DoctorListItem, DoctorPage, DoctorSummary } from "../types";

/**
 * Resumen de una card: `undefined` = cargando, `null` = la API no lo devolvió, `"error"` = falló la
 * llamada (se puede reintentar).
 */
export type SummaryState = DoctorSummary | null | "error" | undefined;

type State = {
  doctors: DoctorListItem[];
  totalCount: number | null;
  /** Siguiente página por pedir; `null` cuando ya no hay más. */
  nextPage: number | null;
  status: "loading" | "ready" | "error";
  summaries: Record<string, Exclude<SummaryState, undefined>>;
};

const EMPTY_STATE: State = {
  doctors: [],
  totalCount: null,
  nextPage: 1,
  status: "loading",
  summaries: {},
};

/** Estado inicial con la página 1 que ya trae el HTML: el scroll sigue desde la 2. */
function stateFrom(page: DoctorPage): State {
  return {
    doctors: page.doctors,
    totalCount: page.totalCount,
    nextPage: page.hasNext ? 2 : null,
    status: "ready",
    summaries: {},
  };
}

export type DoctorSearchOptions = {
  /** Página 1 renderizada en el servidor; sin ella, se pide desde el navegador. */
  initialPage?: DoctorPage;
  /** Solo muestra la carga, sin pedir nada (mientras llega la página 1 del servidor). */
  idle?: boolean;
};

/**
 * Listado con scroll infinito: cada página (`/Doctors/public`) dispara de inmediato los resúmenes de
 * sus doctores en una sola llamada. Puede arrancar con la página 1 que ya renderizó el servidor
 * (`initialPage`). El componente que lo usa se monta con `key` de la búsqueda, así que un cambio de
 * filtros empieza de cero (y descarta lo que estuviera en curso).
 *
 * Las peticiones no se cancelan con `AbortController`: en desarrollo, StrictMode monta, desmonta y
 * vuelve a montar, y cancelar la primera petición la repetía y dejaba en el servidor una
 * `OperationCanceledException` por cada carga. Se piden una sola vez y, si el componente ya no está
 * montado cuando llega la respuesta, se ignora.
 */
export function useDoctorSearch(
  search: DoctorSearchQuery,
  { initialPage, idle = false }: DoctorSearchOptions = {},
) {
  const [state, setState] = useState<State>(() =>
    initialPage ? stateFrom(initialPage) : EMPTY_STATE,
  );
  const initialPageRef = useRef(initialPage);
  const searchRef = useRef(search);
  const mountedRef = useRef(false);
  const startedRef = useRef(false);
  const loadingRef = useRef(!initialPage);

  const loadSummaries = useCallback((ids: string[]) => {
    getDoctorSummaries(searchRef.current, ids)
      .then((summaries) => {
        if (!mountedRef.current) return;
        const byId = new Map(summaries.map((summary) => [summary.doctorId, summary]));
        setState((current) => ({
          ...current,
          summaries: {
            ...current.summaries,
            ...Object.fromEntries(ids.map((id) => [id, byId.get(id) ?? null])),
          },
        }));
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setState((current) => ({
          ...current,
          summaries: {
            ...current.summaries,
            ...Object.fromEntries(ids.map((id) => [id, "error"])),
          },
        }));
      });
  }, []);

  const fetchPage = useCallback(
    (page: number) => {
      loadingRef.current = true;
      searchDoctors(searchRef.current, page)
        .then((result) => {
          if (!mountedRef.current) return;
          loadingRef.current = false;
          setState((current) => {
            const known = new Set(current.doctors.map((doctor) => doctor.id));
            return {
              ...current,
              // Si la búsqueda cambia entre páginas, un doctor podría repetirse: se descarta.
              doctors: [...current.doctors, ...result.doctors.filter((d) => !known.has(d.id))],
              totalCount: result.totalCount,
              nextPage: result.hasNext ? page + 1 : null,
              status: "ready",
            };
          });
          if (result.doctors.length) loadSummaries(result.doctors.map((doctor) => doctor.id));
        })
        .catch(() => {
          if (!mountedRef.current) return;
          loadingRef.current = false;
          setState((current) => ({ ...current, status: "error" }));
        });
    },
    [loadSummaries],
  );

  useEffect(() => {
    mountedRef.current = true;
    if (!startedRef.current && !idle) {
      startedRef.current = true;
      // Con la página 1 del servidor solo faltan sus resúmenes (precios y horarios, siempre en vivo).
      const prefetched = initialPageRef.current;
      if (!prefetched) fetchPage(1);
      else if (prefetched.doctors.length) {
        loadSummaries(prefetched.doctors.map((doctor) => doctor.id));
      }
    }
    return () => {
      mountedRef.current = false;
    };
  }, [fetchPage, loadSummaries, idle]);

  const loadMore = useCallback(() => {
    if (loadingRef.current || state.nextPage === null || state.status !== "ready") return;
    setState((current) => ({ ...current, status: "loading" }));
    fetchPage(state.nextPage);
  }, [fetchPage, state.nextPage, state.status]);

  /** Reintenta la última página que falló (la primera o la siguiente). */
  const retry = useCallback(() => {
    if (state.nextPage === null) return;
    setState((current) => ({ ...current, status: "loading" }));
    fetchPage(state.nextPage);
  }, [fetchPage, state.nextPage]);

  const retrySummary = useCallback(
    (id: string) => {
      setState((current) => {
        const summaries = { ...current.summaries };
        delete summaries[id];
        return { ...current, summaries };
      });
      loadSummaries([id]);
    },
    [loadSummaries],
  );

  return {
    doctors: state.doctors,
    totalCount: state.totalCount,
    status: state.status,
    hasMore: state.nextPage !== null,
    /** Resúmenes ya resueltos por doctor (los que cargan no están). */
    summaries: state.summaries,
    summaryOf: (id: string): SummaryState => state.summaries[id],
    loadMore,
    retry,
    retrySummary,
  };
}
