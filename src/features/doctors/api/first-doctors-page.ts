import "server-only";
import { cacheTags } from "@/shared/config/cache-tags";
import { api, publicCache } from "@/shared/lib/api";
import type { DoctorSearchQuery } from "../lib/doctor-search";
import { type PagedDoctorsDto, toDoctorPage } from "../mappers/doctor.mapper";
import type { DoctorPage } from "../types";
import { doctorsPageQuery } from "./public-doctors";

/**
 * Primera página del listado para el HTML de la búsqueda (SSG/ISR): la ve Google y el paciente no
 * espera a que cargue el JS. Se cachea con el tag `doctors`; las páginas siguientes, los resúmenes y
 * cualquier filtro de query se piden desde el navegador.
 */
export async function getFirstDoctorsPage(search: DoctorSearchQuery): Promise<DoctorPage> {
  const dto = await api.get<PagedDoctorsDto>("/Doctors/public", {
    query: doctorsPageQuery(search, 1),
    ...publicCache([cacheTags.doctors]),
  });
  return toDoctorPage(dto);
}
