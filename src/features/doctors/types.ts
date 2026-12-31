/** Departamento del Perú; en el buscador se presenta como "ciudad". */
export type Department = {
  /** Código INEI de 2 dígitos ("15" = Lima): el filtro `DepartmentCode` de la API. */
  code: string;
  name: string;
  /** Segmento de la URL de búsqueda: `/especialistas/cardiologia/lima`. */
  slug: string;
};

export type Money = { amount: number; currency: string };

/** Doctor de una página del listado (`/Doctors/public`): lo mínimo para pintar la card. */
export type DoctorListItem = {
  id: string;
  /** Con tratamiento si se conoce el sexo: "Dra. Ana Rojas Delgado". */
  displayName: string;
  initials: string;
  photoUrl: string | null;
  specialtyName: string;
};

/** Sede de un doctor dentro del resumen, con sus próximos horarios en el rango buscado. */
export type DoctorLocationSummary = {
  id: string;
  name: string;
  isVirtual: boolean;
  address: string | null;
  coordinates: { lat: number; lng: number } | null;
  price: Money;
  timeZone: string;
  /** Hasta 3 horarios (ISO 8601) dentro del rango de la búsqueda. */
  nextSlots: string[];
};

/** Detalle de la card (`/Doctors/public/summaries`), calculado con los mismos filtros del listado. */
export type DoctorSummary = {
  doctorId: string;
  hasVirtualLocation: boolean;
  priceFrom: Money | null;
  locationNames: string[];
  nextAvailableAt: string | null;
  /** Zona horaria de la sede de la próxima cita (para mostrar la hora local). */
  nextAvailableTimeZone: string | null;
  locations: DoctorLocationSummary[];
};

/** Página del listado ya mapeada. */
export type DoctorPage = {
  doctors: DoctorListItem[];
  page: number;
  totalCount: number;
  hasNext: boolean;
};

/** Agenda de una sede (`/doctors/{id}/locations/{id}/availabilities`): solo horarios libres. */
export type LocationAvailability = {
  locationId: string;
  days: {
    /** `yyyy-MM-dd`, día calendario de la sede. */
    date: string;
    slots: { time: string; iso: string }[];
  }[];
};
