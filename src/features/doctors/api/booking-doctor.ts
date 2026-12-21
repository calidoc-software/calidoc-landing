import "server-only";
import { api } from "@/shared/lib/api";
import { SEARCH_TIME_ZONE } from "../lib/availability";
import { type PublicDoctorDto, toDoctorListItem } from "../mappers/doctor.mapper";
import type { DoctorListItem, Money } from "../types";
import { getLocationAvailability } from "./public-doctors";

type DoctorLocationDto = {
  id: string;
  name: string;
  isVirtual: boolean;
  address: { address: string } | null;
  consultationPrice: { amount: number | string; currency: string };
};

/** Sede de un doctor tal como se muestra en el resumen de la reserva. */
export type BookingLocation = {
  id: string;
  name: string;
  isVirtual: boolean;
  address: string | null;
  price: Money;
};

// Lo que se va a reservar se lee siempre al momento (sin caché): precio y sede deben ser los vigentes.

/** Perfil público del doctor; `null` si no existe. */
export async function getBookingDoctor(doctorId: string): Promise<DoctorListItem | null> {
  try {
    const dto = await api.get<PublicDoctorDto>(`/Doctors/${encodeURIComponent(doctorId)}/public`, {
      cache: "no-store",
    });
    return toDoctorListItem(dto);
  } catch {
    return null;
  }
}

/** Sede activa del doctor; `null` si no existe o ya no está activa. */
export async function getBookingLocation(
  doctorId: string,
  locationId: string,
): Promise<BookingLocation | null> {
  const dtos = await api.get<DoctorLocationDto[]>(
    `/doctors/${encodeURIComponent(doctorId)}/locations`,
    { cache: "no-store" },
  );
  const dto = dtos.find((item) => item.id === locationId);
  if (!dto) return null;
  return {
    id: dto.id,
    name: dto.name,
    isVirtual: dto.isVirtual,
    address: dto.address?.address ?? null,
    price: {
      amount: Number(dto.consultationPrice.amount),
      currency: dto.consultationPrice.currency,
    },
  };
}

const isoDate = new Intl.DateTimeFormat("en-CA", { timeZone: SEARCH_TIME_ZONE });

/**
 * ¿Sigue libre el horario? Se consulta la agenda de ese día: entre que el paciente lo eligió y llega
 * a esta pantalla, otro paciente pudo reservarlo. Las sedes están en Perú (hora de Lima).
 */
export async function isSlotAvailable(
  doctorId: string,
  locationId: string,
  slotIso: string,
): Promise<boolean> {
  const at = Date.parse(slotIso);
  if (Number.isNaN(at) || at <= Date.now()) return false;
  const day = isoDate.format(new Date(at));
  const agenda = await getLocationAvailability(doctorId, locationId, { from: day, to: day });
  return agenda.days.some((item) => item.slots.some((slot) => Date.parse(slot.iso) === at));
}
