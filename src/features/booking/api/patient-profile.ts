import "server-only";
import { api } from "@/shared/lib/api";

type PatientProfileDto = {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  profilePhotoUrl: string | null;
};

/** Datos del paciente con sesión para prellenar la reserva. */
export type PatientProfile = {
  firstName: string;
  lastName: string;
  email: string;
  /** Celular sin el prefijo +51. */
  mobile: string;
  /** Foto de perfil; `null` si no tiene (se muestran sus iniciales). */
  photoUrl: string | null;
};

/** Perfil del paciente autenticado (`/Patients/me`); `null` si la API no lo entrega. */
export async function getPatientProfile(token: string): Promise<PatientProfile | null> {
  try {
    const dto = await api.get<PatientProfileDto>("/Patients/me", { token, cache: "no-store" });
    return {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      mobile: (dto.phoneNumber ?? "").replace(/^\+?51/, ""),
      photoUrl: dto.profilePhotoUrl || null,
    };
  } catch {
    return null;
  }
}
