import { z } from "zod";

const PERSON_NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;

const personName = (required: string, label: string) =>
  z
    .string()
    .trim()
    .min(1, required)
    .min(2, `${label} deben tener al menos 2 letras.`)
    .max(80, `${label} no pueden superar los 80 caracteres.`)
    .regex(PERSON_NAME, "Usa solo letras, espacios, guiones o apóstrofes.");

/** Datos del paciente de la cita (Penpot 09, "Para mí"). */
export const patientDetailsSchema = z.object({
  nombres: personName("Ingresa tus nombres.", "Tus nombres"),
  apellidos: personName("Ingresa tus apellidos.", "Tus apellidos"),
  celular: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .pipe(z.string().regex(/^9\d{8}$/, "Ingresa un celular de 9 dígitos que empiece con 9.")),
});

export type PatientDetailsInput = z.input<typeof patientDetailsSchema>;
export type PatientDetailsField = keyof PatientDetailsInput;
