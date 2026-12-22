import { CalendarDays, Clock, MapPin, ShieldCheck, Video } from "lucide-react";
import { DoctorAvatar, type DoctorListItem } from "@/features/doctors";
import type { BookingLocation } from "@/features/doctors/server";
import { bookingDateLabel, bookingTimeLabel, formatTotal } from "../lib/format";

/** "Resumen de tu cita" (Penpot 06): doctor, sede, fecha y hora, y el total. */
export function BookingSummary({
  doctor,
  location,
  slotIso,
  withProtection = false,
  paid,
}: {
  doctor: DoctorListItem;
  location: BookingLocation;
  slotIso: string;
  /** Incluye "Pago protegido por Calidoc" al pie: es el único formato de esta garantía en el flujo. */
  withProtection?: boolean;
  /** Con la cita pagada (Penpot 16): muestra "Total pagado" con este monto. */
  paid?: { amount: number; currency: string };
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
        <span className="text-sm text-neutral-500">
          {paid ? "Total pagado" : "Total de la consulta"}
        </span>
        <span className="text-2xl font-semibold text-neutral-900">
          {formatTotal(paid ?? location.price)}
        </span>
      </div>

      {withProtection && (
        <div className="mt-5 flex gap-3 border-t border-neutral-200 pt-5">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-secondary-600" />
          <div>
            <p className="text-[0.9375rem] font-semibold text-neutral-900">
              Pago protegido por Calidoc
            </p>
            <p className="mt-1 text-sm text-neutral-700">
              Si el especialista no te atiende, te devolvemos el 100% de tu pago.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
