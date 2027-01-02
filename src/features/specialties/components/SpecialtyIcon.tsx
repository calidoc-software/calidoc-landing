import { Stethoscope } from "lucide-react";
import Image from "next/image";
import { cn } from "@/shared/lib/utils/cn";

/**
 * Íconos propios (Penpot, página "06 — Especialidades"), guardados como
 * `public/icons/specialties/{slug}.svg`. Se mapean por el slug de calidoc-api: una especialidad nueva
 * o con el slug cambiado usa el ícono genérico hasta que se agregue su archivo aquí.
 */
const ICON_SLUGS = new Set([
  "cardiologia",
  "dermatologia",
  "endocrinologia",
  "gastroenterologia",
  "ginecologia-y-obstetricia",
  "medicina-general",
  "medicina-interna",
  "neurologia",
  "nutricion",
  "obstetricia",
  "odontologia-general",
  "odontopediatria",
  "oftalmologia",
  "ortodoncia-y-ortopedia-maxilar",
  "otorrinolaringologia",
  "pediatria",
  "psicologia",
  "psiquiatria",
  "terapia-fisica-y-rehabilitacion",
  "traumatologia-y-ortopedia",
  "urologia",
]);

/** Ícono decorativo de la especialidad (el nombre siempre va al lado como texto). */
export function SpecialtyIcon({ slug, className }: { slug: string; className?: string }) {
  if (!ICON_SLUGS.has(slug)) {
    return (
      <Stethoscope
        aria-hidden
        strokeWidth={1.75}
        className={cn("size-11 shrink-0 p-1 text-tertiary-600", className)}
      />
    );
  }
  return (
    <Image
      src={`/icons/specialties/${slug}.svg`}
      alt=""
      width={44}
      height={44}
      className={cn("size-11 shrink-0", className)}
    />
  );
}
