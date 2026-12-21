import { CalendarDays, Clock, MapPin, Video } from "lucide-react";
import { DoctorAvatar, type DoctorListItem } from "@/features/doctors";
import type { BookingLocation } from "@/features/doctors/server";
import { bookingDateLabel, bookingTimeLabel } from "../lib/format";

const totalFormat = (amount: number, currency: string) =>
  new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);

/** "Resumen de tu cita" (Penpot 06): doctor, sede, fecha y hora, y el total. */
export function BookingSummary({
  doctor,
  location,
  slotIso,
}: {
  doctor: DoctorListItem;
  location: BookingLocation;
  slotIso: string;
}) {
  const LocationIcon = location.isVirtual ? Video : MapPin;
  return (
    <section
      aria-labelledby="resumen-cita"
      className="rounded-xl border border-neutral-200 bg-white p-6"
    >
      <h2 id="resumen-cita" className="text-xl font-semibold">
        Resumen de tu cita
      </h2>
      <div className="mt-5 flex items-center gap-4">
        <DoctorAvatar doctor={doctor} />
        <div className="min-w-0">
          <p className="truncate text-lg leading-tight font-semibold text-neutral-900">
            {doctor.displayName}
          </p>
          {doctor.specialtyName && (
            <p className="mt-0.5 text-sm text-neutral-500">{doctor.specialtyName}</p>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4 border-y border-neutral-200 py-5">
        <div className="flex items-start gap-3">
          <LocationIcon aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-neutral-500" />
          <div>
            <p className="text-base font-medium text-neutral-900">
              {location.isVirtual ? "Consulta virtual" : "Consulta presencial"}
            </p>
            <p className="mt-0.5 text-sm text-neutral-500">
              {location.isVirtual ? "Por videollamada" : (location.address ?? location.name)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-2 text-[0.9375rem] text-neutral-900">
          <span className="flex items-center gap-3">
            <CalendarDays aria-hidden="true" className="size-4.5 text-neutral-500" />
            {bookingDateLabel(slotIso)}
          </span>
          <span className="flex items-center gap-3">
            <Clock aria-hidden="true" className="size-4.5 text-neutral-500" />
            {bookingTimeLabel(slotIso)}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-4">
        <span className="text-sm text-neutral-500">Total de la consulta</span>
        <span className="text-2xl font-semibold text-neutral-900">
          {totalFormat(location.price.amount, location.price.currency)}
        </span>
      </div>
    </section>
  );
}
