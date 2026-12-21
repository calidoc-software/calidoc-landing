import { z } from "zod";

// Simula el guardado en backend: la ubicación solo vive en este navegador.
const STORAGE_KEY = "calidoc:poc-mapa:ubicacion";

const savedLocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().nullable(),
  savedAt: z.iso.datetime(),
});

export type SavedLocation = z.infer<typeof savedLocationSchema>;

export function readSavedLocation(): SavedLocation | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = savedLocationSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeSavedLocation(location: SavedLocation) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
}

export function clearSavedLocation() {
  window.localStorage.removeItem(STORAGE_KEY);
}
