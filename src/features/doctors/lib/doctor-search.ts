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
type SearchSpecialty = { id: number; slug: string; name: string };

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

function parseModality(value: string | undefined): Modality {
  // Sin modalidad (o con una desconocida) se muestran todas.
  return value === "presencial" || value === "virtual" ? value : "todas";
}

/** Resultado de leer una URL de búsqueda: la búsqueda, la URL canónica a la que ir, o 404. */
export type ParsedDoctorSearch =
  | { kind: "search"; search: DoctorSearchQuery }
  | { kind: "redirect"; href: string }
  | { kind: "not-found" };

/**
 * Lee `/especialistas/{especialidad}/{departamento}?modalidad=presencial|virtual
 * &disponibilidad=<opción>&genero=femenino|masculino`. Los dos segmentos son slugs y opcionales;
 * sin especialidad, el departamento va como `?departamento=`.
 *
 * - Un segmento desconocido (o más de dos) es 404: esas URLs no existen.
 * - Un filtro de query desconocido se ignora.
 * - Si la especialidad o el departamento no están donde corresponde, se redirige a la URL canónica:
 *   el formulario del hero sin JS (`?especialidad=…&departamento=…`) o un departamento en virtual,
 *   donde no aplica.
 */
export function parseDoctorSearch(
  segments: string[],
  params: SearchParams,
  specialties: SearchSpecialty[],
  departments: Department[],
): ParsedDoctorSearch {
  if (segments.length > 2) return { kind: "not-found" };
  const [specialtySegment, departmentSegment] = segments;

  const specialtySlug = specialtySegment ?? first(params.especialidad);
  const specialty = specialtySlug
    ? specialties.find((item) => item.slug === specialtySlug)
    : undefined;
  if (specialtySegment && !specialty) return { kind: "not-found" };

  const departmentSlug = departmentSegment ?? first(params.departamento);
  const department = departmentSlug
    ? departments.find((item) => item.slug === departmentSlug)
    : undefined;
  if (departmentSegment && !department) return { kind: "not-found" };

  const modality = parseModality(first(params.modalidad));
  const gender = first(params.genero);
  const search: DoctorSearchQuery = {
    specialty: specialty && { id: specialty.id, slug: specialty.slug, name: specialty.name },
    modality,
    city: modality === "virtual" ? undefined : department,
    availability: parseAvailability(first(params.disponibilidad)),
    gender: gender && gender in GENDERS ? (gender as Gender) : undefined,
  };

  // Solo se compara dónde van la especialidad y el departamento: el orden u otros parámetros de la
  // query (utm, etc.) no provocan redirección.
  const canonical = new URL(doctorSearchHref(filtersOf(search)), "http://localhost");
  const misplaced =
    [routes.specialists, ...segments].join("/") !== canonical.pathname ||
    first(params.especialidad) !== undefined ||
    (first(params.departamento) ?? null) !== canonical.searchParams.get("departamento");
  return misplaced
    ? { kind: "redirect", href: `${canonical.pathname}${canonical.search}` }
    : { kind: "search", search };
}

/** Filtros editables (barra y modal): slugs y valores de la URL; `""` = sin filtro. */
export type SearchFilters = {
  specialty: string;
  modality: Modality;
  department: string;
  availability: Availability;
  gender: Gender | "";
};

const NO_FILTERS: SearchFilters = {
  specialty: "",
  modality: "todas",
  department: "",
  availability: DEFAULT_AVAILABILITY,
  gender: "",
};

export function filtersOf(search: DoctorSearchQuery): SearchFilters {
  return {
    specialty: search.specialty?.slug ?? "",
    modality: search.modality,
    department: search.city?.slug ?? "",
    availability: search.availability,
    gender: search.gender ?? "",
  };
}

/**
 * URL de resultados: especialidad y departamento en el path (`/especialistas/cardiologia/lima`) y el
 * resto como query. Omite lo que no filtra para que el link quede corto; lo que no se indica queda
 * sin filtrar (`doctorSearchHref({ specialty: "cardiologia" })` → `/especialistas/cardiologia`).
 */
export function doctorSearchHref(partial: Partial<SearchFilters>): string {
  const filters = { ...NO_FILTERS, ...partial };
  const department = filters.modality === "virtual" ? "" : filters.department;
  const path: string[] = [routes.specialists];
  const params = new URLSearchParams();

  if (filters.specialty) {
    path.push(encodeURIComponent(filters.specialty));
    if (department) path.push(encodeURIComponent(department));
  } else if (department) {
    // Sin especialidad va como query: el primer segmento del path siempre es la especialidad.
    params.set("departamento", department);
  }
  if (filters.modality !== "todas") params.set("modalidad", filters.modality);
  if (filters.availability !== DEFAULT_AVAILABILITY) {
    params.set("disponibilidad", filters.availability);
  }
  if (filters.gender) params.set("genero", filters.gender);

  const query = params.toString();
  return query ? `${path.join("/")}?${query}` : path.join("/");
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
