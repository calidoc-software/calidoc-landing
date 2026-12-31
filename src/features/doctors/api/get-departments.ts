import "server-only";
import { cacheTags } from "@/shared/config/cache-tags";
import { api, publicCache } from "@/shared/lib/api";
import { type DepartmentDto, toDepartment } from "../mappers/department.mapper";
import type { Department } from "../types";

/** Departamentos del Perú (ubigeo INEI), ordenados por nombre. Son la "ciudad" del buscador. */
export async function getDepartments(): Promise<Department[]> {
  const dtos = await api.get<DepartmentDto[]>(
    "/ubigeo/departments",
    publicCache([cacheTags.departments], 86400),
  );
  return dtos.map(toDepartment);
}
