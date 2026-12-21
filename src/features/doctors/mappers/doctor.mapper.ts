import type { DoctorListItem, DoctorPage } from "../types";

export type PublicDoctorDto = {
  id: string;
  firstName: string;
  lastName: string;
  profilePhotoUrl: string | null;
  specialty: { id: number; name: string; slug: string } | null;
  sex: "Male" | "Female" | null;
};

export type PagedDoctorsDto = {
  currentPage: number;
  totalCount: number;
  hasNext: boolean;
  results: PublicDoctorDto[];
};

const TITLES = { Female: "Dra.", Male: "Dr." } as const;

function initials(firstName: string, lastName: string): string {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();
}

export function toDoctorListItem(dto: PublicDoctorDto): DoctorListItem {
  const name = `${dto.firstName} ${dto.lastName}`.trim();
  return {
    id: dto.id,
    // Sin sexo registrado no se adivina el tratamiento: solo el nombre.
    displayName: dto.sex ? `${TITLES[dto.sex]} ${name}` : name,
    initials: initials(dto.firstName, dto.lastName),
    photoUrl: dto.profilePhotoUrl,
    specialtyName: dto.specialty?.name ?? "",
  };
}

export function toDoctorPage(dto: PagedDoctorsDto): DoctorPage {
  return {
    doctors: dto.results.map(toDoctorListItem),
    page: dto.currentPage,
    totalCount: dto.totalCount,
    hasNext: dto.hasNext,
  };
}
