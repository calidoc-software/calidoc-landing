import type { LocationAvailability } from "../types";

export type LocationAvailabilityDto = {
  locationId: string;
  slotDurationMinutes: number;
  days: {
    date: string;
    hasAvailability: boolean;
    slots: { time: string; scheduledAt: string; available: boolean }[];
  }[];
};

export function toLocationAvailability(dto: LocationAvailabilityDto): LocationAvailability {
  return {
    locationId: dto.locationId,
    days: dto.days.map((day) => ({
      date: day.date,
      // Los horarios ocupados no se muestran: solo se puede elegir lo que está libre.
      slots: day.slots
        .filter((slot) => slot.available)
        .map((slot) => ({ time: slot.time, iso: slot.scheduledAt })),
    })),
  };
}
