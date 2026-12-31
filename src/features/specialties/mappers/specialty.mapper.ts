import type { Specialty } from "../types";

export type PublicSpecialtyDto = {
  id: number;
  name: string;
  slug: string;
  shortConcept?: string | null;
  isPopular?: boolean;
  imageUrl?: string | null;
};

export function toSpecialty(dto: PublicSpecialtyDto): Specialty {
  return {
    id: dto.id,
    name: dto.name,
    slug: dto.slug,
    shortConcept: dto.shortConcept ?? null,
    isPopular: dto.isPopular ?? false,
    imageUrl: dto.imageUrl ?? null,
  };
}
