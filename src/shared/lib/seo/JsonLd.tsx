import type { JsonLdNode } from "./structured-data";

/**
 * Datos estructurados (schema.org) como `<script type="application/ld+json">`. Es un bloque de datos,
 * no se ejecuta, así que la CSP no lo afecta. Se escapa `<` para que un texto con `</script>` no
 * pueda cerrar la etiqueta.
 */
export function JsonLd({ nodes }: { nodes: JsonLdNode[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes });
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON serializado y con `<` escapado.
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }}
    />
  );
}
