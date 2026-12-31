import type { Metadata } from "next";
import { site } from "@/shared/config/site";

type PageMetadataInput = {
  /** Título completo, tal como debe verse en Google (incluye "| Calidoc"). */
  title: string;
  description: string;
  /** Ruta canónica, sin query (`/especialistas/cardiologia`). Next la vuelve absoluta con `metadataBase`. */
  path: string;
  /** `false` → `noindex, follow`: Google sigue los enlaces pero no muestra la página. */
  index?: boolean;
};

/**
 * Metadata de una página indexable: título, descripción, canonical y Open Graph.
 * Open Graph se repite completo porque Next no lo mezcla con el del layout: lo reemplaza.
 */
export function pageMetadata({
  title,
  description,
  path,
  index = true,
}: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: site.locale,
      url: path,
      title,
      description,
    },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
