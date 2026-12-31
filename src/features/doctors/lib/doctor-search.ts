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

type SearchSpecialty = { id: number; slug: string; name: string };
/** Query de la URL: `URLSearchParams` o el `useSearchParams()` de Next. */
type QueryParams = Pick<URLSearchParams, "get" | "has">;

/** Departamento por defecto de las tarjetas de especialidad y de las páginas pre-generadas. */
export const DEFAULT_DEPARTMENT_SLUG = "lima";

/**
 * Parámetros de query que pueden cambiar la búsqueda del path. `especialidad` solo llega del
 * formulario del hero cuando se envía sin JS (`/especialistas?especialidad=…`).
 */
export const SEARCH_QUERY_PARAMS = [
  "especialidad",
  "departamento",
  "modalidad",
  "disponibilidad",
  "genero",
] as const;

const read = (params: QueryParams, name: string) => params.get(name)?.trim() || undefined;

function parseModality(value: string | undefined): Modality {
  // Sin modalidad (o con una desconocida) se muestran todas.
  return value === "presencial" || value === "virtual" ? value : "todas";
}

function parseGender(value: string | undefined): Gender | undefined {
  return value && value in GENDERS ? (value as Gender) : undefined;
}

/**
 * Búsqueda del path `/especialistas/{especialidad}/{departamento}` (ambos slugs, opcionales), con
 * los filtros de query por defecto. Es lo que renderiza el servidor: la página es estática y no lee
 * la query. `null` si un segmento no existe o hay más de dos: esas URLs son 404.
 */
export function resolveSearchPath(
  segments: string[],
  specialties: SearchSpecialty[],
  departments: Department[],
): DoctorSearchQuery | null {
  if (segments.length > 2) return null;
  const [specialtySlug, departmentSlug] = segments;
  const specialty = specialtySlug
    ? specialties.find((item) => item.slug === specialtySlug)
    : undefined;
  const city = departmentSlug
    ? departments.find((item) => item.slug === departmentSlug)
    : undefined;
  if ((specialtySlug && !specialty) || (departmentSlug && !city)) return null;

  return {
    specialty: specialty && { id: specialty.id, slug: specialty.slug, name: specialty.name },
    modality: "todas",
    city,
    availability: DEFAULT_AVAILABILITY,
  };
}

/**
 * Aplica la query (`?modalidad=presencial|virtual&disponibilidad=<opción>&genero=femenino|masculino`
 * y, sin especialidad, `?departamento=<slug>`) sobre la búsqueda del path. Corre en el navegador.
 * Lo que no se reconoce se ignora; en virtual no hay departamento.
 */
export function applySearchQuery(
  base: DoctorSearchQuery,
  params: QueryParams,
  departments: Department[],
): DoctorSearchQuery {
  const modality = parseModality(read(params, "modalidad"));
  const departmentSlug = base.specialty ? undefined : read(params, "departamento");
  const city = base.city ?? departments.find((item) => item.slug === departmentSlug);
  return {
    specialty: base.specialty,
    modality,
    city: modality === "virtual" ? undefined : city,
    availability: parseAvailability(read(params, "disponibilidad")),
    gender: parseGender(read(params, "genero")),
  };
}

/**
 * URL canónica si la actual tiene la especialidad o el departamento fuera de lugar; `null` si ya lo
 * es. Pasa con el formulario del hero antes de cargar el JS (`?especialidad=…&departamento=…`), con
 * `?departamento=` junto a una especialidad o con un departamento en virtual, donde no aplica.
 * Solo se compara dónde van esos dos filtros: el orden u otros parámetros (utm…) no cuentan.
 */
export function canonicalSearchHref(pathname: string, params: QueryParams): string | null {
  const segments = pathname.slice(routes.specialists.length).split("/").filter(Boolean);
  const modality = parseModality(read(params, "modalidad"));
  const target = new URL(
    doctorSearchHref({
      specialty: segments[0] ?? read(params, "especialidad"),
      department: segments[1] ?? read(params, "departamento"),
      modality,
      availability: parseAvailability(read(params, "disponibilidad")),
      gender: parseGender(read(params, "genero")) ?? "",
    }),
    "http://localhost",
  );
  const misplaced =
    target.pathname !== pathname ||
    params.has("especialidad") ||
    (read(params, "departamento") ?? null) !== target.searchParams.get("departamento");
  return misplaced ? `${target.pathname}${target.search}` : null;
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
