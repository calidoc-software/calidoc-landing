import type { DoctorListItem, DoctorSummary, Money } from "../types";

/** Un consultorio presencial en el mapa (pin con su precio). */
export type DoctorMapPin = {
  /** Id de la sede: identifica al pin. */
  id: string;
  doctorId: string;
  doctorName: string;
  locationName: string;
  lat: number;
  lng: number;
  price: Money;
};

/**
 * Pines de los doctores ya cargados: sus sedes presenciales con coordenadas, según los resúmenes
 * (que ya vienen filtrados por la búsqueda). Las virtuales no tienen lugar en el mapa, y un doctor
 * sin resumen todavía (cargando o con error) no aporta pines hasta que llegue.
 */
export function mapPinsOf(
  doctors: DoctorListItem[],
  summaries: Record<string, DoctorSummary | null | "error">,
): DoctorMapPin[] {
  return doctors.flatMap((doctor) => {
    const summary = summaries[doctor.id];
    if (!summary || summary === "error") return [];
    return summary.locations.flatMap((location) =>
      !location.isVirtual && location.coordinates
        ? [
            {
              id: location.id,
              doctorId: doctor.id,
              doctorName: doctor.displayName,
              locationName: location.name,
              lat: location.coordinates.lat,
              lng: location.coordinates.lng,
              price: location.price,
            },
          ]
        : [],
    );
  });
}
