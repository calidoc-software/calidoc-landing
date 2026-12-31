export type Specialty = {
  id: number;
  name: string;
  slug: string;
  shortConcept: string | null;
  /** Especialidad popular: su página de búsqueda se pre-genera y se indexa. */
  isPopular: boolean;
  imageUrl: string | null;
};
