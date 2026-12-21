import { z } from "zod";
import type { AddressSuggestion, Coordinates } from "../types";

const BASE_URL = "https://api.geoapify.com/v1/geocode";
// Prioriza resultados cerca de Lima sin excluir el resto del Perú.
const LIMA_BIAS = "proximity:-77.0428,-12.0464";

const resultSchema = z.object({
  place_id: z.string().optional(),
  formatted: z.string(),
  address_line1: z.string().optional(),
  address_line2: z.string().optional(),
  lat: z.number(),
  lon: z.number(),
});
const responseSchema = z.object({ results: z.array(resultSchema) });

export class GeoapifyError extends Error {
  constructor(readonly status: number) {
    super(`Geoapify respondió ${status}`);
  }
}

export function geoapifyErrorMessage(error: unknown): string {
  if (error instanceof GeoapifyError) {
    if (error.status === 401 || error.status === 403) {
      return "La API key de Geoapify no es válida o no permite este dominio.";
    }
    if (error.status === 429)
      return "Se alcanzó el límite de búsquedas de Geoapify. Intenta luego.";
  }
  return "No pudimos buscar direcciones. Revisa tu conexión e intenta de nuevo.";
}

async function geocode(path: string, params: Record<string, string>, signal: AbortSignal) {
  const query = new URLSearchParams({ ...params, lang: "es", format: "json" });
  const response = await fetch(`${BASE_URL}/${path}?${query}`, { signal });
  if (!response.ok) throw new GeoapifyError(response.status);
  return responseSchema.parse(await response.json()).results;
}

export async function searchAddresses(
  text: string,
  apiKey: string,
  signal: AbortSignal,
): Promise<AddressSuggestion[]> {
  const results = await geocode(
    "autocomplete",
    { text, apiKey, filter: "countrycode:pe", bias: LIMA_BIAS, limit: "6" },
    signal,
  );
  return results.map((result, index) => ({
    id: result.place_id ?? `${result.lat},${result.lon},${index}`,
    title: result.address_line1 ?? result.formatted,
    subtitle: result.address_line2 ?? "",
    formatted: result.formatted,
    coordinates: { lat: result.lat, lng: result.lon },
  }));
}

export async function reverseGeocode(
  { lat, lng }: Coordinates,
  apiKey: string,
  signal: AbortSignal,
): Promise<string | null> {
  const [result] = await geocode("reverse", { lat: String(lat), lon: String(lng), apiKey }, signal);
  return result?.formatted ?? null;
}
