import { site } from "@/shared/config/site";

/** Nodo de schema.org. Sin `@context`: lo agrega `<JsonLd>` una sola vez para todo el grafo. */
export type JsonLdNode = { "@type": string; [property: string]: unknown };

/** URL absoluta del sitio a partir de una ruta (`/especialistas` → `https://calidoc.pe/especialistas`). */
export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}

/** Migas de pan (`BreadcrumbList`): Google las muestra en lugar de la URL en los resultados. */
export function breadcrumbList(items: { name: string; path: string }[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
