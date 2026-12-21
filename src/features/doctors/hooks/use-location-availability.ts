"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLocationAvailability } from "../api/public-doctors";
import type { DateRange } from "../lib/availability";
import type { LocationAvailability } from "../types";

/** `undefined` = cargando (o aún no pedida), `"error"` = falló y se puede reintentar. */
export type AvailabilityState = LocationAvailability | "error" | undefined;

const keyOf = (locationId: string, range: DateRange) => `${locationId}|${range.from}`;

/**
 * Agenda de un doctor por sede y semana, pedida a demanda (solo la sede y la semana a la vista) y
 * guardada mientras el modal esté abierto: volver a una sede o semana ya vista no repite la llamada.
 *
 * Sin `AbortController`, igual que `useDoctorSearch`: cada agenda se pide una sola vez (también con
 * el doble montaje de StrictMode) y una respuesta que llega con el modal ya cerrado se ignora.
 */
export function useLocationAvailability(doctorId: string) {
  const [byKey, setByKey] = useState<Record<string, LocationAvailability | "error">>({});
  const requested = useRef(new Set<string>());
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(
    (locationId: string, range: DateRange) => {
      const key = keyOf(locationId, range);
      if (requested.current.has(key)) return;
      requested.current.add(key);
      getLocationAvailability(doctorId, locationId, range)
        .then((availability) => {
          if (mounted.current) setByKey((all) => ({ ...all, [key]: availability }));
        })
        .catch(() => {
          if (!mounted.current) return;
          requested.current.delete(key);
          setByKey((all) => ({ ...all, [key]: "error" }));
        });
    },
    [doctorId],
  );

  const retry = useCallback(
    (locationId: string, range: DateRange) => {
      const key = keyOf(locationId, range);
      setByKey((all) => {
        const next = { ...all };
        delete next[key];
        return next;
      });
      load(locationId, range);
    },
    [load],
  );

  return {
    availabilityOf: (locationId: string, range: DateRange): AvailabilityState =>
      byKey[keyOf(locationId, range)],
    load,
    retry,
  };
}
