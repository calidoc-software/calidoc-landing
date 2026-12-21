"use client";

import { ArrowRight, ChevronLeft, ChevronRight, Video, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { routes } from "@/shared/config/routes";
import { cn } from "@/shared/lib/utils/cn";
import { Button } from "@/shared/ui/Button";
import { Radio } from "@/shared/ui/Radio";
import { Skeleton } from "@/shared/ui/Skeleton";
import { useLocationAvailability } from "../hooks/use-location-availability";
import { addDays, type DateRange, dateInZone, daysBetween, todayInLima } from "../lib/availability";
import { formatPrice } from "../lib/format";
import { dayOfMonth, longDateLabel, monthLabel, weekdayLabel } from "../lib/slots";
import type { DoctorListItem, DoctorLocationSummary, DoctorSummary } from "../types";
import { DoctorAvatar } from "./DoctorAvatar";

/** Semanas que se pueden recorrer desde hoy: ~60 días, el mismo tope del filtro de la búsqueda. */
const MAX_WEEKS = 9;
const SKELETON_DATES = ["d1", "d2", "d3", "d4", "d5", "d6", "d7"];
const SKELETON_TIMES = ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"];

const chipBase =
  "flex items-center justify-center rounded-control border font-medium transition-colors duration-200";
const chipIdle = "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-400";
const chipActive = "border-primary-500 bg-primary-500 text-white";
const arrowButton =
  "grid size-9 place-items-center rounded-control border border-neutral-200 bg-white text-neutral-900 transition-colors duration-200 hover:border-neutral-400 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:border-neutral-200";

export type ScheduleTarget = {
  doctor: DoctorListItem;
  summary: DoctorSummary;
  locationId: string;
  /** Horario elegido desde la card (chip): llega preseleccionado. */
  slotIso?: string;
};

type ScheduleDialogProps = ScheduleTarget & {
  onClose: () => void;
};

/** Rango de la semana `week` (0 = la que empieza hoy). */
function weekRange(today: string, week: number): DateRange {
  const from = addDays(today, week * 7);
  return { from, to: addDays(from, 6) };
}

/** Semana en la que cae un horario: la de la card o el primero libre de la sede. */
function weekOf(today: string, iso: string | undefined, location?: DoctorLocationSummary) {
  const first = iso ?? location?.nextSlots[0];
  if (!first || !location) return 0;
  const week = Math.floor(daysBetween(today, dateInZone(first, location.timeZone)) / 7);
  return Math.min(Math.max(week, 0), MAX_WEEKS - 1);
}

/**
 * Modal "Agenda tu consulta" (Penpot 03): sede, fecha y hora. Las fechas se ven por semana (de hoy
 * en adelante, con flechas) y la agenda se pide solo para la sede y la semana a la vista, a demanda.
 * Se monta al abrirse y se desmonta al cerrarse (cada apertura parte de cero).
 */
export function ScheduleDialog({
  doctor,
  summary,
  locationId: initialLocationId,
  slotIso: initialSlot,
  onClose,
}: ScheduleDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [navigating, startNavigation] = useTransition();
  const id = useId();
  const [today] = useState(todayInLima);
  const { availabilityOf, load, retry } = useLocationAvailability(doctor.id);

  const [locationId, setLocationId] = useState(initialLocationId);
  // Abre en la semana del horario elegido en la card o del primer horario libre de la sede.
  const [week, setWeek] = useState(() =>
    weekOf(
      today,
      initialSlot,
      summary.locations.find((item) => item.id === initialLocationId),
    ),
  );
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [pickedSlot, setPickedSlot] = useState<string | null>(initialSlot ?? null);

  const location = summary.locations.find((item) => item.id === locationId);
  const range = useMemo(() => weekRange(today, week), [today, week]);
  const state = availabilityOf(locationId, range);
  const days = state && state !== "error" ? state.days : [];
  const hasSlots = days.some((item) => item.slots.length > 0);
  // Fecha visible: la que eligió el paciente, la del horario que trajo desde la card o la primera
  // con horarios libres de la semana. Se deriva en lugar de sincronizarla con un efecto.
  const slotDay = pickedSlot
    ? days.find((item) => item.slots.some((slot) => slot.iso === pickedSlot))?.date
    : undefined;
  const date =
    (pickedDate && days.some((item) => item.date === pickedDate) ? pickedDate : null) ??
    slotDay ??
    days.find((item) => item.slots.length)?.date ??
    null;
  const day = days.find((item) => item.date === date);
  const slot = day?.slots.find((item) => item.iso === pickedSlot) ?? null;

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    load(locationId, range);
  }, [load, locationId, range]);

  /** Reserva de este horario; `volver` regresa a esta misma búsqueda. */
  function bookingHref(slotIso: string) {
    const query = new URLSearchParams({
      sede: locationId,
      horario: slotIso,
      volver: `${window.location.pathname}${window.location.search}`,
    });
    return `${routes.booking}/${encodeURIComponent(doctor.id)}?${query}`;
  }

  function chooseLocation(next: string) {
    setLocationId(next);
    setWeek(
      weekOf(
        today,
        undefined,
        summary.locations.find((item) => item.id === next),
      ),
    );
    setPickedDate(null);
    setPickedSlot(null);
  }

  function changeWeek(delta: number) {
    setWeek((current) => current + delta);
    setPickedDate(null);
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: el clic es solo sobre el fondo; Escape cubre el teclado.
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(37.5rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.25rem] bg-white p-0 text-neutral-900 shadow-raised backdrop:bg-neutral-900/40"
    >
      <div className="flex flex-col gap-6 p-6 sm:p-7.5">
        <header className="flex items-start justify-between gap-4">
          <h2 id={`${id}-title`} className="text-[1.625rem] font-semibold">
            Agenda tu consulta
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-9 shrink-0 place-items-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <div className="flex items-center gap-4">
          <DoctorAvatar doctor={doctor} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-neutral-900">{doctor.displayName}</p>
            {doctor.specialtyName && (
              <p className="text-sm text-neutral-500">{doctor.specialtyName}</p>
            )}
          </div>
        </div>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-3 text-base font-semibold text-neutral-900">
            Lugar de atención
          </legend>
          {summary.locations.map((item) => {
            const checked = item.id === locationId;
            return (
              // biome-ignore lint/a11y/noLabelWithoutControl: el control es <Radio>, un input nativo.
              <label
                key={item.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-control border px-4 py-3 transition-colors duration-200 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary-500/30",
                  checked
                    ? "border-primary-500 bg-primary-50"
                    : "border-neutral-200 bg-white hover:border-neutral-400",
                )}
              >
                <Radio
                  name={`${id}-location`}
                  value={item.id}
                  checked={checked}
                  onChange={() => chooseLocation(item.id)}
                  className="mt-0.5"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-base font-semibold text-neutral-900">{item.name}</span>
                  <span className="flex items-center gap-1.5 text-sm text-neutral-500">
                    {item.isVirtual && <Video aria-hidden="true" className="size-3.5" />}
                    {item.isVirtual ? "Consulta por videollamada" : item.address}
                  </span>
                </span>
                <span className="shrink-0 text-base font-semibold text-neutral-900">
                  {formatPrice(item.price)}
                </span>
              </label>
            );
          })}
        </fieldset>

        <section aria-labelledby={`${id}-dates`} aria-busy={state === undefined}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 id={`${id}-dates`} className="text-base font-semibold tracking-normal">
              Selecciona una fecha
            </h3>
            <div className="flex items-center gap-2">
              <p aria-live="polite" className="mr-1 text-sm text-neutral-500">
                {monthLabel(date ?? range.from)}
              </p>
              <button
                type="button"
                onClick={() => changeWeek(-1)}
                disabled={week === 0}
                aria-label="Semana anterior"
                className={arrowButton}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => changeWeek(1)}
                disabled={week >= MAX_WEEKS - 1}
                aria-label="Semana siguiente"
                className={arrowButton}
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
          {state === "error" ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 p-4"
            >
              <p className="text-sm text-neutral-700">No pudimos cargar la agenda de esta sede.</p>
              <Button variant="secondary" shape="control" onClick={() => retry(locationId, range)}>
                Reintentar
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {state === undefined
                ? SKELETON_DATES.map((key) => (
                    <Skeleton key={key} className="h-15 rounded-control" />
                  ))
                : days.map((item) => {
                    const selected = item.date === date;
                    const empty = item.slots.length === 0;
                    return (
                      <button
                        key={item.date}
                        type="button"
                        disabled={empty}
                        aria-pressed={selected}
                        aria-label={`${longDateLabel(item.date)}${empty ? ", sin horarios" : ""}`}
                        onClick={() => setPickedDate(item.date)}
                        className={cn(
                          chipBase,
                          "h-15 flex-col gap-0.5 disabled:cursor-not-allowed disabled:border-neutral-100 disabled:bg-neutral-50 disabled:text-neutral-400",
                          selected ? chipActive : chipIdle,
                        )}
                      >
                        <span className="text-xs font-medium sm:text-sm">
                          {weekdayLabel(item.date)}
                        </span>
                        <span className="text-xl leading-none font-semibold">
                          {dayOfMonth(item.date)}
                        </span>
                      </button>
                    );
                  })}
            </div>
          )}
          {state !== undefined && state !== "error" && !hasSlots && (
            <p className="mt-3 text-sm text-neutral-500">
              No hay horarios libres esta semana.{" "}
              {week < MAX_WEEKS - 1 && (
                <button
                  type="button"
                  onClick={() => changeWeek(1)}
                  className="font-semibold text-primary-500 hover:text-primary-400"
                >
                  Ver la siguiente
                </button>
              )}
            </p>
          )}
        </section>

        {state !== "error" && (state === undefined || day) && (
          <section aria-labelledby={`${id}-times`} aria-busy={state === undefined}>
            <h3 id={`${id}-times`} className="mb-3 text-base font-semibold tracking-normal">
              Horarios disponibles
            </h3>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {state === undefined
                ? SKELETON_TIMES.map((key) => (
                    <Skeleton key={key} className="h-9.5 rounded-control" />
                  ))
                : day?.slots.map((item) => {
                    const selected = item.iso === slot?.iso;
                    return (
                      <button
                        key={item.iso}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPickedSlot(item.iso)}
                        className={cn(chipBase, "h-9.5 text-sm", selected ? chipActive : chipIdle)}
                      >
                        {item.time}
                      </button>
                    );
                  })}
            </div>
          </section>
        )}

        <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-neutral-200 pt-5">
          <div aria-live="polite">
            <p className="text-sm text-neutral-500">
              {slot && date ? `${longDateLabel(date)} · ${slot.time}` : "Elige un horario"}
            </p>
            {location && (
              <p className="text-[1.625rem] leading-tight font-semibold text-neutral-900">
                {formatPrice(location.price)}
              </p>
            )}
          </div>
          <Button
            size="lg"
            shape="control"
            disabled={!slot || navigating}
            aria-busy={navigating}
            onClick={() => slot && startNavigation(() => router.push(bookingHref(slot.iso)))}
            className="w-full sm:w-55"
          >
            {navigating ? "Cargando…" : "Continuar"}
            {!navigating && <ArrowRight aria-hidden="true" className="size-4" />}
          </Button>
        </footer>
      </div>
    </dialog>
  );
}
