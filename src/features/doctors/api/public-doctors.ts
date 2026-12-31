import { api } from "@/shared/lib/api";
import type { DateRange } from "../lib/availability";
import { type DoctorSearchQuery, doctorSearchFilters, genderFilter } from "../lib/doctor-search";
import {
  type LocationAvailabilityDto,
  toLocationAvailability,
} from "../mappers/availability.mapper";
import { type PagedDoctorsDto, toDoctorPage } from "../mappers/doctor.mapper";
import { type DoctorSummaryDto, toDoctorSummary } from "../mappers/doctor-summary.mapper";
import type { DoctorPage, DoctorSummary, LocationAvailability } from "../types";

// Fetchers públicos (sin token ni datos del paciente) que se llaman desde el navegador: el listado
// carga por páginas con scroll infinito y cada página pide sus resúmenes. Son GET en paralelo y
// cancelables; una Server Action los serializaría (Next ejecuta una a la vez) y no se podría abortar.

export const DOCTORS_PAGE_SIZE = 10;

/** Query de `/Doctors/public` para una página: la comparten el navegador y la primera página del servidor. */
export function doctorsPageQuery(search: DoctorSearchQuery, page: number) {
  return {
    ...doctorSearchFilters(search),
    SpecialtyId: search.specialty?.id,
    Sex: genderFilter(search),
    PageNumber: page,
    PageSize: DOCTORS_PAGE_SIZE,
  };
}

export function searchDoctors(
  search: DoctorSearchQuery,
  page: number,
  signal?: AbortSignal,
): Promise<DoctorPage> {
  return api
    .get<PagedDoctorsDto>("/Doctors/public", { signal, query: doctorsPageQuery(search, page) })
    .then(toDoctorPage);
}

/** Resúmenes de los doctores de una página, con los mismos filtros (fechas, modalidad, departamento). */
export function getDoctorSummaries(
  search: DoctorSearchQuery,
  doctorIds: string[],
  signal?: AbortSignal,
): Promise<DoctorSummary[]> {
  return api
    .get<DoctorSummaryDto[]>("/Doctors/public/summaries", {
      signal,
      query: { ...doctorSearchFilters(search), DoctorIds: doctorIds },
    })
    .then((dtos) => dtos.map(toDoctorSummary));
}

/** Agenda completa de una sede en un rango (`from`/`to` inclusive, `yyyy-MM-dd`). */
export function getLocationAvailability(
  doctorId: string,
  locationId: string,
  range: DateRange,
  signal?: AbortSignal,
): Promise<LocationAvailability> {
  return api
    .get<LocationAvailabilityDto>(
      `/doctors/${encodeURIComponent(doctorId)}/locations/${encodeURIComponent(locationId)}/availabilities`,
      { signal, query: { from: range.from, to: range.to } },
    )
    .then(toLocationAvailability);
}
