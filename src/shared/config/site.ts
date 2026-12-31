import { env } from "@/shared/lib/env";

/** Datos del sitio para metadata, sitemap y JSON-LD. */
export const site = {
  name: "Calidoc",
  url: env.NEXT_PUBLIC_SITE_URL,
  /** Open Graph usa `es_PE`; schema.org y `hreflang`, `es-PE`. */
  locale: "es_PE",
  language: "es-PE",
} as const;
