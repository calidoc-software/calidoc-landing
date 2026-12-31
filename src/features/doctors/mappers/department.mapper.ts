import type { Department } from "../types";

export type DepartmentDto = { code: string; name: string; slug: string };

export function toDepartment(dto: DepartmentDto): Department {
  return { code: dto.code, name: dto.name, slug: dto.slug };
}
