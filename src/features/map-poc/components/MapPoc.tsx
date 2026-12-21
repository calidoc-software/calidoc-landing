"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Crosshair, History, Save, Trash2 } from "lucide-react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "@/shared/lib/env";
import { createMap, loadMapLibre, type MapLibre } from "@/shared/lib/map";
import { Button } from "@/shared/ui/Button";
import { SAMPLE_LOCATIONS } from "../data/sample-locations";
import { reverseGeocode } from "../lib/geoapify";
import {
  clearSavedLocation,
  readSavedLocation,
  type SavedLocation,
  writeSavedLocation,
} from "../lib/saved-location";
import type { AddressSuggestion, Coordinates, SampleLocation } from "../types";
import { AddressSearch } from "./AddressSearch";

const PIN_ZOOM = 16;
const apiKey = env.NEXT_PUBLIC_GEOAPIFY_API_KEY;

type AddressState =
  | { kind: "none" }
  | { kind: "loading" }
  | { kind: "known"; text: string }
  | { kind: "unknown" };

const formatCoordinate = (value: number) => value.toFixed(6);
const dateFormatter = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" });

// Pin editable: gota azul (acción) con borde blanco para leerse sobre cualquier fondo del mapa.
function createPinElement() {
  const element = document.createElement("div");
  element.className = "cursor-grab text-primary-500 drop-shadow-md active:cursor-grabbing";
  element.setAttribute("aria-hidden", "true");
  element.innerHTML =
    '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17c0 11.6 15.5 25.5 15.5 25.5S32.5 28.6 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="currentColor" stroke="white" stroke-width="3"/><circle cx="17" cy="17" r="5.5" fill="white"/></svg>';
  return element;
}

const priceFormatter = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  maximumFractionDigits: 0,
});

// Pines de prueba con precio. Dos capas a propósito: MapLibre posiciona el elemento raíz con
// `transform`, así que la raíz no lleva transiciones ni escalas (animarían la posición y el pin
// "saltaría"); el estilo y el hover van en el botón interior.
function createSampleElement(location: SampleLocation) {
  const root = document.createElement("div");
  root.className = "hover:z-10 focus-within:z-10";
  const pill = document.createElement("button");
  pill.type = "button";
  pill.dataset.locationId = location.id;
  pill.setAttribute(
    "aria-label",
    `${location.name}, consulta desde ${priceFormatter.format(location.price)}`,
  );
  pill.className =
    "cursor-pointer whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[0.8125rem] font-semibold text-neutral-900 shadow-card transition-[background-color,border-color,color,scale] duration-150 ease-out-soft hover:scale-105 hover:border-primary-500 hover:bg-primary-500 hover:text-white motion-reduce:hover:scale-100";
  pill.textContent = priceFormatter.format(location.price);
  root.append(pill);
  return root;
}

export function MapPoc() {
  const containerRef = useRef<HTMLElement>(null);
  const libRef = useRef<MapLibre | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pinRef = useRef<Marker | null>(null);
  const reverseRef = useRef<AbortController | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [pin, setPin] = useState<Coordinates | null>(null);
  const [address, setAddress] = useState<AddressState>({ kind: "none" });
  const [saved, setSaved] = useState<SavedLocation | null>(null);
  const [showSamples, setShowSamples] = useState(true);
  const [notice, setNotice] = useState("");

  const resolveAddress = useCallback((coordinates: Coordinates) => {
    reverseRef.current?.abort();
    if (!apiKey) {
      setAddress({ kind: "none" });
      return;
    }
    const controller = new AbortController();
    reverseRef.current = controller;
    setAddress({ kind: "loading" });
    reverseGeocode(coordinates, apiKey, controller.signal)
      .then((text) => setAddress(text ? { kind: "known", text } : { kind: "unknown" }))
      .catch(() => {
        if (!controller.signal.aborted) setAddress({ kind: "unknown" });
      });
  }, []);

  // Coloca (o mueve) el pin editable. Sin `knownAddress`, la dirección se obtiene por geocodificación
  // inversa; con `fly`, el mapa se centra en el punto.
  const placePin = useCallback(
    (coordinates: Coordinates, options: { fly?: boolean; knownAddress?: string | null } = {}) => {
      const lib = libRef.current;
      const map = mapRef.current;
      if (!lib || !map) return;

      const lngLat: [number, number] = [coordinates.lng, coordinates.lat];
      if (pinRef.current) {
        pinRef.current.setLngLat(lngLat);
      } else {
        const marker = new lib.Marker({
          element: createPinElement(),
          anchor: "bottom",
          draggable: true,
        })
          .setLngLat(lngLat)
          .addTo(map);
        marker.on("dragend", () => {
          const { lat, lng } = marker.getLngLat();
          setPin({ lat, lng });
          resolveAddress({ lat, lng });
        });
        pinRef.current = marker;
      }

      setPin(coordinates);
      if (options.knownAddress) {
        reverseRef.current?.abort();
        setAddress({ kind: "known", text: options.knownAddress });
      } else {
        resolveAddress(coordinates);
      }
      // flyTo respeta prefers-reduced-motion por defecto (salta sin animar).
      if (options.fly) map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), PIN_ZOOM) });
    },
    [resolveAddress],
  );

  const restore = useCallback(() => {
    const location = readSavedLocation();
    setSaved(location);
    if (!location) {
      setNotice("No hay una ubicación guardada en este navegador.");
      return;
    }
    placePin(location, { fly: true, knownAddress: location.address });
    setNotice("Ubicación guardada recuperada.");
  }, [placePin]);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;

    loadMapLibre()
      .then((lib) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        libRef.current = lib;
        let loaded = false;

        map = createMap(lib, container);
        map.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");

        map.on("load", () => {
          if (cancelled || !map) return;
          loaded = true;
          mapRef.current = map;
          setStatus("ready");
          // Simula volver a la pantalla: si hay una ubicación guardada, se vuelve a pintar.
          const location = readSavedLocation();
          setSaved(location);
          if (location) placePin(location, { fly: true, knownAddress: location.address });
        });
        map.on("error", (event) => {
          if (!loaded) {
            console.error("No se pudo cargar el mapa", event.error);
            setStatus("error");
          }
        });
        map.on("click", (event) => {
          // Los clics sobre un pin (abrir popup, arrastrar) no mueven el pin editable.
          const target = event.originalEvent.target;
          if (target instanceof Element && target.closest(".maplibregl-marker")) return;
          placePin({ lat: event.lngLat.lat, lng: event.lngLat.lng });
        });
      })
      .catch((error: unknown) => {
        console.error("No se pudo cargar MapLibre", error);
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      reverseRef.current?.abort();
      map?.remove();
      mapRef.current = null;
      pinRef.current = null;
    };
  }, [placePin]);

  useEffect(() => {
    const lib = libRef.current;
    const map = mapRef.current;
    if (status !== "ready" || !showSamples || !lib || !map) return;
    const markers = SAMPLE_LOCATIONS.map((location) =>
      new lib.Marker({ element: createSampleElement(location), anchor: "center" })
        .setLngLat([location.lng, location.lat])
        // Pendiente: al hacer clic, resaltar el doctor de esta sede en el listado de la izquierda.
        .addTo(map),
    );
    return () => {
      for (const marker of markers) marker.remove();
    };
  }, [status, showSamples]);

  function fitSamples() {
    const lib = libRef.current;
    const map = mapRef.current;
    if (!lib || !map) return;
    const bounds = new lib.LngLatBounds();
    for (const location of SAMPLE_LOCATIONS) bounds.extend([location.lng, location.lat]);
    if (pin) bounds.extend([pin.lng, pin.lat]);
    setShowSamples(true);
    map.fitBounds(bounds, { padding: 64, maxZoom: 15 });
  }

  function save() {
    if (!pin) return;
    const location: SavedLocation = {
      ...pin,
      address: address.kind === "known" ? address.text : null,
      savedAt: new Date().toISOString(),
    };
    writeSavedLocation(location);
    setSaved(location);
    setNotice("Ubicación guardada en este navegador.");
  }

  function forget() {
    clearSavedLocation();
    setSaved(null);
    setNotice("Se borró la ubicación guardada.");
  }

  function selectSuggestion(suggestion: AddressSuggestion) {
    placePin(suggestion.coordinates, { fly: true, knownAddress: suggestion.formatted });
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[23rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-card">
        <AddressSearch apiKey={apiKey} onSelect={selectSuggestion} />

        <section aria-labelledby="poc-ubicacion" className="rounded-xl bg-neutral-50 p-4">
          <h2 id="poc-ubicacion" className="text-sm font-semibold text-neutral-900">
            Ubicación seleccionada
          </h2>
          {pin ? (
            <>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs font-medium text-neutral-500">Latitud</dt>
                  <dd className="text-base font-semibold text-neutral-900 tabular-nums">
                    {formatCoordinate(pin.lat)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-neutral-500">Longitud</dt>
                  <dd className="text-base font-semibold text-neutral-900 tabular-nums">
                    {formatCoordinate(pin.lng)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-sm text-neutral-700" aria-live="polite">
                {address.kind === "loading" && "Buscando dirección…"}
                {address.kind === "known" && address.text}
                {address.kind === "unknown" && "No encontramos una dirección para este punto."}
                {address.kind === "none" && "Dirección no disponible sin API key de Geoapify."}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-neutral-500">
              Busca una dirección o haz clic en el mapa para colocar el pin.
            </p>
          )}
        </section>

        <div className="flex flex-col gap-2">
          <Button onClick={save} disabled={!pin}>
            <Save aria-hidden="true" className="size-4" />
            Guardar ubicación
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={restore} disabled={status !== "ready"}>
              <History aria-hidden="true" className="size-4" />
              Recuperar
            </Button>
            <Button variant="secondary" onClick={forget} disabled={!saved}>
              <Trash2 aria-hidden="true" className="size-4" />
              Borrar
            </Button>
          </div>
          <p className="text-xs text-neutral-500">
            {saved
              ? `Guardada el ${dateFormatter.format(new Date(saved.savedAt))} (${formatCoordinate(saved.lat)}, ${formatCoordinate(saved.lng)}).`
              : "Aún no hay una ubicación guardada. Se guarda solo en este navegador (localStorage)."}
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-neutral-200 pt-5">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-neutral-900">
            <input
              type="checkbox"
              checked={showSamples}
              onChange={(event) => setShowSamples(event.target.checked)}
              className="size-4.5 accent-primary-500"
            />
            Mostrar sedes de prueba ({SAMPLE_LOCATIONS.length})
          </label>
          <Button variant="soft" onClick={fitSamples} disabled={status !== "ready"}>
            <Crosshair aria-hidden="true" className="size-4" />
            Ver todas las sedes
          </Button>
        </div>

        <p role="status" className="sr-only">
          {notice}
        </p>
      </aside>

      <div className="relative h-[60svh] min-h-[26rem] overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 lg:h-[calc(100svh-15rem)]">
        <section
          ref={containerRef}
          // h-full y no absolute: el CSS de MapLibre (sin capa) fuerza position: relative en el contenedor.
          className="h-full w-full"
          aria-label="Mapa interactivo. Haz clic para colocar el pin o arrástralo para ajustarlo."
        />
        {status !== "ready" && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <p className="text-sm font-medium text-neutral-500">
              {status === "loading"
                ? "Cargando mapa…"
                : "No se pudo cargar el mapa. Revisa la consola (CSP o red) y recarga."}
            </p>
          </div>
        )}
        {status === "ready" && (
          <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-card">
            Haz clic en el mapa o arrastra el pin para ajustar la ubicación
          </p>
        )}
      </div>
    </div>
  );
}
