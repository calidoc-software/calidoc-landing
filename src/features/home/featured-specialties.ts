export type FeaturedSpecialty = {
  slug: string;
  name: string;
  description: string;
  imageUrl: string | null;
};

/**
 * Contenido provisional. Las 3 primeras tarjetas saldrán de calidoc-api (nombre, descripción y
 * foto): al conectarlo, `page.tsx` debe pasar los datos mapeados desde `getPublicSpecialties()`
 * y este archivo se elimina.
 */
export const staticFeaturedSpecialties: FeaturedSpecialty[] = [
  {
    slug: "cardiologia",
    name: "Cardiología",
    description: "Cuida tu corazón con controles, diagnóstico y seguimiento especializado.",
    imageUrl: null,
  },
  {
    slug: "dermatologia",
    name: "Dermatología",
    description: "Tratamiento de la piel, el cabello y las uñas, en consulta o por video.",
    imageUrl: null,
  },
  {
    slug: "pediatria",
    name: "Pediatría",
    description: "Atención médica para bebés, niños y adolescentes en cada etapa.",
    imageUrl: null,
  },
];
