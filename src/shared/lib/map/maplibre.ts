import type { Map as MapLibreMap, MapOptions } from "maplibre-gl";
import { applyMapTheme } from "./map-theme";

export type MapLibre = typeof import("maplibre-gl");

/** OpenFreeMap (estilo Liberty): teselas vectoriales gratuitas y sin API key. */
export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

export const LIMA_CENTER = { lat: -12.0464, lng: -77.0428 };

let workerReady = false;

/**
 * Carga MapLibre a demanda (son ~250 KB: solo se descargan donde hay un mapa). Su worker es un
 * archivo aparte: se emite como asset estático y se le indica la URL una sola vez.
 */
export async function loadMapLibre(): Promise<MapLibre> {
  const lib = await import("maplibre-gl");
  if (!workerReady) {
    lib.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
    workerReady = true;
  }
  return lib;
}

/**
 * Mapa base de Calidoc: estilo Liberty con la paleta tipo Google y etiquetas en español, centrado en
 * Lima. El contenedor debe medir por sí mismo (`h-full w-full`): el CSS de MapLibre, que va sin capa,
 * le fuerza `position: relative`.
 */
export function createMap(
  lib: MapLibre,
  container: HTMLElement,
  options: Partial<MapOptions> = {},
): MapLibreMap {
  const map = new lib.Map({
    container,
    style: MAP_STYLE_URL,
    center: [LIMA_CENTER.lng, LIMA_CENTER.lat],
    zoom: 12,
    attributionControl: { compact: true },
    ...options,
  });
  map.on("style.load", () => applyMapTheme(map));
  return map;
}
