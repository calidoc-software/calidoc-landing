"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { LngLatBounds, Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createMap, loadMapLibre, type MapLibre } from "@/shared/lib/map";
import { Skeleton } from "@/shared/ui/Skeleton";
import { formatPrice } from "../lib/format";
import type { DoctorMapPin } from "../lib/map-pins";

const FIT_PADDING = 64;
const MAX_FIT_ZOOM = 15;

type PinMarker = {
  marker: Marker;
  root: HTMLElement;
  button: HTMLButtonElement;
  pin: DoctorMapPin;
};

/**
 * Pin de precio (Penpot 01/02): pastilla blanca, borde gris y precio; las sedes del doctor abierto
 * van con borde y texto azul. Dos capas a propósito: MapLibre posiciona la raíz con `transform`, así
 * que la raíz no lleva transiciones (animarían la posición y el pin "saltaría"); el estilo va en el
 * botón interior.
 */
function createPinElement(pin: DoctorMapPin, onSelect: (doctorId: string) => void) {
  const root = document.createElement("div");
  root.className = "hover:z-20 focus-within:z-20 data-[active=true]:z-10";
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute(
    "aria-label",
    `${pin.doctorName}, ${pin.locationName}: ${formatPrice(pin.price)}`,
  );
  button.setAttribute("aria-pressed", "false");
  button.className =
    "h-9 min-w-[5.5rem] cursor-pointer whitespace-nowrap rounded-full border border-neutral-200 bg-white px-3.5 text-[0.9375rem] font-semibold text-neutral-900 shadow-card transition-colors duration-150 hover:border-primary-500 hover:text-primary-500 data-[active=true]:border-primary-500 data-[active=true]:text-primary-500";
  button.textContent = formatPrice(pin.price);
  button.addEventListener("click", () => onSelect(pin.doctorId));
  root.append(button);
  return { root, button };
}

function boundsOf(lib: MapLibre, pins: DoctorMapPin[]): LngLatBounds {
  const bounds = new lib.LngLatBounds();
  for (const pin of pins) bounds.extend([pin.lng, pin.lat]);
  return bounds;
}

type DoctorsMapProps = {
  pins: DoctorMapPin[];
  /** Doctor con la card abierta: sus sedes se resaltan. */
  activeDoctorId: string | null;
  /** Clic en un pin: abre la card de su doctor. */
  onSelectDoctor: (doctorId: string) => void;
  /** Aviso sobre el mapa (p. ej. búsqueda solo virtual, sin consultorios que mostrar). */
  note?: string | null;
};

/**
 * Mapa de la búsqueda con un pin por consultorio presencial de los doctores cargados. Los pines se
 * agregan y quitan por diferencia (no se recrean al cargar otra página) y el encuadre inicial se hace
 * una sola vez, con los primeros pines, para no mover el mapa mientras el paciente lo explora.
 */
export function DoctorsMap({ pins, activeDoctorId, onSelectDoctor, note }: DoctorsMapProps) {
  const containerRef = useRef<HTMLElement>(null);
  const libRef = useRef<MapLibre | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef(new Map<string, PinMarker>());
  const fittedRef = useRef(false);
  const activeRef = useRef<string | null>(null);
  // Los pines llaman siempre a la versión más reciente del callback sin tener que recrearse.
  const onSelectRef = useRef(onSelectDoctor);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    onSelectRef.current = onSelectDoctor;
  }, [onSelectDoctor]);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;
    const markers = markersRef.current;

    loadMapLibre()
      .then((lib) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        libRef.current = lib;
        let loaded = false;
        map = createMap(lib, container);
        map.addControl(new lib.NavigationControl({ showCompass: false }), "bottom-right");
        map.on("load", () => {
          if (cancelled || !map) return;
          loaded = true;
          mapRef.current = map;
          setStatus("ready");
        });
        map.on("error", (event) => {
          if (!loaded) {
            console.error("No se pudo cargar el mapa", event.error);
            setStatus("error");
          }
        });
      })
      .catch((error: unknown) => {
        console.error("No se pudo cargar MapLibre", error);
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      map?.remove();
      markers.clear();
      mapRef.current = null;
      fittedRef.current = false;
    };
  }, []);

  // Pines: agrega los nuevos y quita los que ya no están. El primer lote encuadra el mapa.
  useEffect(() => {
    const lib = libRef.current;
    const map = mapRef.current;
    if (status !== "ready" || !lib || !map) return;
    const markers = markersRef.current;
    const ids = new Set(pins.map((pin) => pin.id));

    for (const [id, entry] of markers) {
      if (!ids.has(id)) {
        entry.marker.remove();
        markers.delete(id);
      }
    }
    for (const pin of pins) {
      if (markers.has(pin.id)) continue;
      const { root, button } = createPinElement(pin, (doctorId) => onSelectRef.current(doctorId));
      const marker = new lib.Marker({ element: root, anchor: "center" })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);
      markers.set(pin.id, { marker, root, button, pin });
    }

    if (!fittedRef.current && pins.length > 0) {
      fittedRef.current = true;
      map.fitBounds(boundsOf(lib, pins), {
        padding: FIT_PADDING,
        maxZoom: MAX_FIT_ZOOM,
        duration: 0,
      });
    }
  }, [status, pins]);

  // Resaltado del doctor abierto. Si cambió y alguna de sus sedes está fuera de la vista, el mapa
  // se mueve para mostrarlas todas.
  useEffect(() => {
    const lib = libRef.current;
    const map = mapRef.current;
    if (status !== "ready" || !lib || !map) return;

    const active: DoctorMapPin[] = [];
    for (const { root, button, pin } of markersRef.current.values()) {
      const isActive = pin.doctorId === activeDoctorId;
      root.dataset.active = String(isActive);
      button.dataset.active = String(isActive);
      button.setAttribute("aria-pressed", String(isActive));
      if (isActive) active.push(pin);
    }

    if (activeRef.current === activeDoctorId) return;
    activeRef.current = activeDoctorId;
    const view = map.getBounds();
    if (active.length > 0 && active.some((pin) => !view.contains([pin.lng, pin.lat]))) {
      // fitBounds respeta prefers-reduced-motion (salta sin animar).
      map.fitBounds(boundsOf(lib, active), {
        padding: FIT_PADDING,
        maxZoom: Math.max(map.getZoom(), 13),
      });
    }
  }, [status, pins, activeDoctorId]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
      <section
        ref={containerRef}
        // h-full y no absolute: el CSS de MapLibre (sin capa) fuerza position: relative.
        className="h-full w-full"
        aria-label="Mapa de consultorios. Cada pin muestra el precio de la consulta en esa sede."
      />
      {status === "loading" && <Skeleton className="absolute inset-0 rounded-none" />}
      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <p className="text-sm font-medium text-neutral-500">
            No pudimos cargar el mapa. Los especialistas siguen disponibles en la lista.
          </p>
        </div>
      )}
      {status === "ready" && note && (
        <p className="pointer-events-none absolute top-4 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-control bg-white px-4 py-2.5 text-center text-sm font-medium text-neutral-700 shadow-card">
          {note}
        </p>
      )}
    </div>
  );
}
