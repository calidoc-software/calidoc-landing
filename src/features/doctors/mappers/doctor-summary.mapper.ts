import type { DoctorLocationSummary, DoctorSummary, Money } from "../types";

type MoneyDto = { amount: number; currency: string };

type LocationSummaryDto = {
  id: string;
  name: string;
  isVirtual: boolean;
  // La API declara la dirección como obligatoria, pero llega null en las sedes virtuales.
  address: {
    address: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
  price: MoneyDto;
  timeZoneId: string;
  nextSlots: string[];
};

export type DoctorSummaryDto = {
  doctorId: string;
  hasVirtualLocation: boolean;
  priceFrom: MoneyDto | null;
  locationNames: string[];
  nextAvailableAt: string | null;
  nextAvailableLocationId: string | null;
  locations: LocationSummaryDto[];
};

const toMoney = (dto: MoneyDto): Money => ({ amount: dto.amount, currency: dto.currency });

function toLocation(dto: LocationSummaryDto): DoctorLocationSummary {
  const { latitude, longitude } = dto.address ?? {};
  return {
    id: dto.id,
    name: dto.name,
    isVirtual: dto.isVirtual,
    address: dto.address?.address ?? null,
    coordinates: latitude != null && longitude != null ? { lat: latitude, lng: longitude } : null,
    price: toMoney(dto.price),
    timeZone: dto.timeZoneId,
    nextSlots: dto.nextSlots,
  };
}

export function toDoctorSummary(dto: DoctorSummaryDto): DoctorSummary {
  const locations = dto.locations.map(toLocation);
  const next = locations.find((location) => location.id === dto.nextAvailableLocationId);
  return {
    doctorId: dto.doctorId,
    hasVirtualLocation: dto.hasVirtualLocation,
    priceFrom: dto.priceFrom ? toMoney(dto.priceFrom) : null,
    locationNames: dto.locationNames,
    nextAvailableAt: dto.nextAvailableAt,
    nextAvailableTimeZone: next?.timeZone ?? null,
    locations,
  };
}
