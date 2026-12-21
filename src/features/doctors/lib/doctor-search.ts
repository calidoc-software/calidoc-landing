import { routes } from "@/shared/config/routes";
import type { Department } from "../types";
import {
  AVAILABILITY_OPTIONS,
  type Availability,
  availabilityRange,
  DEFAULT_AVAILABILITY,
  parseAvailability,
} from "./availability";

/** Tipo de consulta (`?modalidad=`), en el orden del modal de filtros. */
export const MODALITIES = { todas: "Todas", presencial: "Presencial", virtual: "Virtual" } as const;
export type Modality = keyof typeof MODALITIES;

/** Cómo se lee la modalidad en la píldora del header y en el subtítulo. */
const MODALITY_SUMMARY: Record<Modality, string> = {
  todas: "Presencial y virtual",
  presencial: "Presencial",
  virtual: "Virtual",
};

/** Género del especialista (`?genero=`); sin valor = sin preferencia. */
export const GENDERS = { femenino: "Femenino", masculino: "Masculino" } as const;
export type Gender = keyof typeof GENDERS;
const GENDER_TO_API = { femenino: "Female", masculino: "Male" } as const;

/** Búsqueda que llega por la URL, ya resuelta a nombres para mostrar e ids para la API. */
export type DoctorSearchQuery = {
  specialty?: { id: number; slug: string; name: string };
  modality: Modality;
  /** No aplica en virtual: la API ignora el departamento para las sedes virtuales. */
  city?: Department;
  availability: Availability;
  gender?: Gender;
};

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

function parseModality(value: string | undefined): Modality {
  // Sin modalidad se asume virtual, como envía el buscador del hero por defecto.
  return value === "presencial" || value === "todas" ? value : "virtual";
}

/**
 * Lee `?especialidad=<slug>&modalidad=todas|presencial|virtual&ciudad=<código de departamento>
 * &disponibilidad=<opción>&genero=femenino|masculino`.
 * Lo que no se reconoce se ignora: una especialidad o ciudad desconocida equivale a no filtrar.
 */
export function parseDoctorSearch(
  params: SearchParams,
  specialties: { id: number; slug: string; name: string }[],
  departments: Department[],
): DoctorSearchQuery {
  const slug = first(params.especialidad);
  const specialty = slug ? specialties.find((item) => item.slug === slug) : undefined;
  const modality = parseModality(first(params.modalidad));
  const cityValue = modality === "virtual" ? undefined : first(params.ciudad);
  const city = cityValue ? departments.find((item) => item.code === cityValue) : undefined;
  const gender = first(params.genero);

  return {
    specialty: specialty && { id: specialty.id, slug: specialty.slug, name: specialty.name },
    modality,
    city,
    availability: parseAvailability(first(params.disponibilidad)),
    gender: gender && gender in GENDERS ? (gender as Gender) : undefined,
  };
}

/** Filtros editables (barra y modal): valores de la URL; `""` = sin filtro. */
export type SearchFilters = {
  specialty: string;
  modality: Modality;
  department: string;
  availability: Availability;
  gender: Gender | "";
};

export function filtersOf(search: DoctorSearchQuery): SearchFilters {
  return {
    specialty: search.specialty?.slug ?? "",
    modality: search.modality,
    department: search.city?.code ?? "",
    availability: search.availability,
    gender: search.gender ?? "",
  };
}

/** URL de resultados para unos filtros. Omite lo que no filtra para que el link quede corto. */
export function doctorSearchHref(filters: SearchFilters): string {
  const params = new URLSearchParams();
  if (filters.specialty) params.set("especialidad", filters.specialty);
  params.set("modalidad", filters.modality);
  if (filters.department && filters.modality !== "virtual")
    params.set("ciudad", filters.department);
  if (filters.availability !== DEFAULT_AVAILABILITY) {
    params.set("disponibilidad", filters.availability);
  }
  if (filters.gender) params.set("genero", filters.gender);
  return `${routes.doctors}?${params}`;
}

/** Clave estable de la búsqueda: cuando cambia, el listado se reinicia desde la página 1. */
export function doctorSearchKey(search: DoctorSearchQuery): string {
  return doctorSearchHref(filtersOf(search));
}

/** Filtros comunes al listado (`/Doctors/public`) y a los resúmenes (`/Doctors/public/summaries`). */
export function doctorSearchFilters(search: DoctorSearchQuery, now = new Date()) {
  const range = availabilityRange(search.availability, now);
  const consultationType = {
    todas: undefined,
    presencial: "InPerson",
    virtual: "Virtual",
  } as const;
  return {
    DepartmentCode: search.city?.code,
    ConsultationType: consultationType[search.modality],
    From: range?.from,
    To: range?.to,
  };
}

/** Filtro de género, que solo acepta el listado (los resúmenes no lo necesitan). */
export function genderFilter(search: DoctorSearchQuery) {
  return search.gender ? GENDER_TO_API[search.gender] : undefined;
}

/** Título de la pestaña: "Dermatología en Lima", "Dermatología", "Especialistas en Lima"… */
export function doctorSearchTitle({ specialty, city }: DoctorSearchQuery): string {
  const subject = specialty?.name ?? "Especialistas";
  return city ? `${subject} en ${city.name}` : subject;
}

/** Título con el total: "5 especialistas en Cardiología · Lima", "1 especialista en Lima". */
export function doctorResultsTitle(search: DoctorSearchQuery, total: number): string {
  // Sin resultados el estado vacío ya lo explica: "0 especialistas…" no aporta.
  if (total === 0) return doctorSearchTitle(search);
  const { specialty, city } = search;
  const count = `${total} ${total === 1 ? "especialista" : "especialistas"}`;
  if (specialty) {
    return city ? `${count} en ${specialty.name} · ${city.name}` : `${count} en ${specialty.name}`;
  }
  return city ? `${count} en ${city.name}` : count;
}

/** Subtítulo: "Consulta presencial · Próximos 7 días". */
export function doctorSearchSubtitle({ modality, availability }: DoctorSearchQuery): string {
  return `Consulta ${MODALITY_SUMMARY[modality].toLowerCase()} · ${AVAILABILITY_OPTIONS[availability]}`;
}

/** Partes de la píldora del header: especialidad, departamento y modalidad. */
export function searchSummaryParts(search: DoctorSearchQuery): string[] {
  return [
    search.specialty?.name ?? "Todas las especialidades",
    search.city && `${search.city.name}, Perú`,
    MODALITY_SUMMARY[search.modality],
  ].filter((part): part is string => Boolean(part));
}
