"use client";

import { ChevronDown, CircleCheck, MapPin, Video } from "lucide-react";
import { type MouseEvent, useId } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { Skeleton } from "@/shared/ui/Skeleton";
import type { SummaryState } from "../hooks/use-doctor-search";
import { formatPrice, nextAvailabilityLabel } from "../lib/format";
import { groupSlotsByDay } from "../lib/slots";
import type { DoctorListItem, DoctorLocationSummary, DoctorSummary } from "../types";
import { DoctorAvatar } from "./DoctorAvatar";

/** Hasta este número de sedes presenciales se listan por nombre; con más, se muestra el total. */
const MAX_NAMED_LOCATIONS = 2;

/**
 * Sedes en línea, separadas por una barra: "[pin] San Isidro | [cámara] Virtual",
 * "[pin] 3 sedes | [cámara] Virtual". El resumen ya viene filtrado por la modalidad buscada.
 */
function LocationsLine({ summary }: { summary: DoctorSummary }) {
  const names = summary.locationNames;
  const physical = names.length > MAX_NAMED_LOCATIONS ? [`${names.length} sedes`] : names;

  // Cada elemento lleva la barra a su izquierda; la lista se corre hacia la izquierda y el contenedor
  // la recorta, así no queda una barra suelta al inicio de cada línea cuando el texto se parte.
  return (
    <div className="min-w-0 overflow-hidden">
      <ul
        aria-label="Sedes"
        className="-ml-[1.5625rem] flex flex-wrap items-center gap-y-1 text-sm text-neutral-900"
      >
        {physical.map((label, index) => (
          <li key={label} className={ITEM}>
            {index === 0 && (
              <MapPin aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
            )}
            {label}
          </li>
        ))}
        {summary.hasVirtualLocation && (
          <li className={ITEM}>
            <Video aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
            Virtual
          </li>
        )}
      </ul>
    </div>
  );
}

const ITEM = "ml-3 flex items-center gap-2 border-l border-neutral-300 pl-3";

function priceText(summary: DoctorSummary) {
  if (!summary.priceFrom) return null;
  const prices = new Set(summary.locations.map((location) => location.price.amount));
  return { prefix: prices.size > 1 ? "Desde" : null, value: formatPrice(summary.priceFrom) };
}

type ToggleProps = { expanded: boolean; panelId: string; onToggle: () => void };

function SummaryDetails({
  summary,
  expanded,
  panelId,
  onToggle,
}: { summary: DoctorSummary } & ToggleProps) {
  const price = priceText(summary);

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <LocationsLine summary={summary} />
        {price && (
          <p className="shrink-0 text-sm text-neutral-500">
            {price.prefix && <span>{price.prefix} </span>}
            <span className="text-[0.9375rem] font-semibold text-neutral-900">{price.value}</span>
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4">
        {summary.nextAvailableAt ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-secondary-600">
            <CircleCheck aria-hidden="true" className="size-4" />
            {nextAvailabilityLabel(
              summary.nextAvailableAt,
              summary.nextAvailableTimeZone ?? undefined,
            )}
          </p>
        ) : (
          <p className="text-sm text-neutral-500">Sin horarios libres en estas fechas</p>
        )}
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary-500 hover:text-primary-400 active:text-primary-600"
        >
          {expanded ? "Ocultar horarios" : "Ver horarios"}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 transition-transform duration-200 motion-reduce:transition-none",
              expanded && "rotate-180",
            )}
          />
        </button>
      </div>
    </>
  );
}

type OpenSchedule = (locationId: string, slotIso?: string) => void;

function LocationSchedule({
  location,
  onOpenSchedule,
}: {
  location: DoctorLocationSummary;
  onOpenSchedule: OpenSchedule;
}) {
  const groups = groupSlotsByDay(location.nextSlots, location.timeZone);

  return (
    <li className="flex flex-col gap-1 rounded-control border border-neutral-200 bg-white px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold tracking-normal text-neutral-900">{location.name}</h3>
        <p className="shrink-0 text-sm font-semibold text-neutral-900">
          {formatPrice(location.price)}
        </p>
      </div>
      <p className="flex items-center gap-1.5 text-[0.8125rem] text-neutral-500">
        {location.isVirtual && <Video aria-hidden="true" className="size-3.5" />}
        {location.isVirtual ? "Consulta por videollamada" : location.address}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        {groups.length ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {groups.map((group) => (
              <div key={group.label} className="flex items-center gap-2">
                <span className="min-w-14 text-[0.8125rem] text-secondary-600">{group.label}</span>
                {group.slots.map((slot) => (
                  <button
                    key={slot.iso}
                    type="button"
                    onClick={() => onOpenSchedule(location.id, slot.iso)}
                    aria-label={`${group.label}, ${slot.time}`}
                    className="h-7 min-w-16 rounded-[0.4375rem] bg-primary-50 px-2.5 text-[0.8125rem] font-medium text-primary-600 transition-colors duration-200 hover:bg-primary-100 active:bg-primary-200"
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[0.8125rem] text-neutral-500">Sin horarios libres en estas fechas</p>
        )}
        <button
          type="button"
          onClick={() => onOpenSchedule(location.id)}
          className="shrink-0 text-[0.8125rem] font-medium text-primary-500 hover:text-primary-400 hover:underline"
        >
          Ver más ›
        </button>
      </div>
    </li>
  );
}

/** Sedes con sus próximos horarios; se despliega con una transición de altura (grid 0fr → 1fr). */
function SchedulesPanel({
  summary,
  expanded,
  panelId,
  onOpenSchedule,
}: {
  summary: DoctorSummary;
  expanded: boolean;
  panelId: string;
  onOpenSchedule: OpenSchedule;
}) {
  return (
    <div
      id={panelId}
      data-card-panel
      inert={!expanded}
      // -mt-4 compensa el gap de la card cuando está cerrada; al abrirse, el pt-4 interior lo repone.
      className={cn(
        "-mt-4 grid transition-[grid-template-rows] duration-300 ease-out-soft motion-reduce:transition-none",
        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <ul aria-label="Sedes y próximos horarios" className="flex flex-col gap-2 pt-4">
          {summary.locations.map((location) => (
            <LocationSchedule
              key={location.id}
              location={location}
              onOpenSchedule={onOpenSchedule}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-4.5 w-44" />
        <Skeleton className="h-5 w-20" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-4 w-24" />
      </div>
    </>
  );
}

type DoctorCardProps = {
  doctor: DoctorListItem;
  summary: SummaryState;
  expanded: boolean;
  onToggle: () => void;
  onRetrySummary: () => void;
  /** Abre el modal de agenda en una sede (y con un horario ya elegido, si viene de un chip). */
  onOpenSchedule: OpenSchedule;
};

// Clics que no deben abrir/cerrar la card: controles propios y el contenido ya desplegado.
const IGNORE_CARD_CLICK = "button, a, input, [data-card-panel]";

export function DoctorCard({
  doctor,
  summary,
  expanded,
  onToggle,
  onRetrySummary,
  onOpenSchedule,
}: DoctorCardProps) {
  const panelId = useId();
  const loaded = summary !== undefined && summary !== null && summary !== "error";
  const isOpen = loaded && expanded;

  function handleCardClick(event: MouseEvent<HTMLElement>) {
    if (!loaded) return;
    if ((event.target as Element).closest(IGNORE_CARD_CLICK)) return;
    onToggle();
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: el clic en la card es un atajo de mouse; con teclado, el control es el botón "Ver horarios".
    <article
      aria-labelledby={`doctor-${doctor.id}`}
      aria-busy={summary === undefined}
      onClick={handleCardClick}
      className={cn(
        "flex flex-col gap-4 rounded-xl border p-5 shadow-soft transition-colors duration-200",
        isOpen ? "border-primary-500 bg-primary-50" : "border-neutral-200 bg-white",
        loaded && !isOpen && "cursor-pointer hover:border-neutral-300",
      )}
    >
      <header className="flex items-center gap-4">
        <DoctorAvatar doctor={doctor} />
        <div className="min-w-0">
          <h2
            id={`doctor-${doctor.id}`}
            className="truncate text-lg leading-tight font-semibold text-neutral-900"
          >
            {doctor.displayName}
          </h2>
          {doctor.specialtyName && (
            <p className="mt-0.5 text-sm text-neutral-500">{doctor.specialtyName}</p>
          )}
        </div>
      </header>

      {summary === undefined && <SummarySkeleton />}
      {summary === "error" && (
        <p className="text-sm text-neutral-500">
          No pudimos cargar sus sedes y horarios.{" "}
          <button
            type="button"
            onClick={onRetrySummary}
            className="font-semibold text-primary-500 hover:text-primary-400 hover:underline"
          >
            Reintentar
          </button>
        </p>
      )}
      {summary === null && (
        <p className="text-sm text-neutral-500">Sus sedes y horarios no están disponibles.</p>
      )}
      {loaded && (
        <>
          <SummaryDetails
            summary={summary}
            expanded={isOpen}
            panelId={panelId}
            onToggle={onToggle}
          />
          <SchedulesPanel
            summary={summary}
            expanded={isOpen}
            panelId={panelId}
            onOpenSchedule={onOpenSchedule}
          />
        </>
      )}
    </article>
  );
}

export function DoctorCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-soft"
    >
      <div className="flex items-center gap-4">
        <Skeleton className="size-13 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>
      <SummarySkeleton />
    </div>
  );
}
