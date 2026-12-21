import type { Department } from "../types";

export type DepartmentDto = { code: string; name: string };

export function toDepartment(dto: DepartmentDto): Department {
  return { code: dto.code, name: dto.name };
}
