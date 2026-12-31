import { z } from "zod";

// Variables públicas (NEXT_PUBLIC_*): seguras para importar desde Client Components.
// Las variables privadas (AUTH_SECRET, etc.) irán en un archivo aparte con `server-only`.
const schema = z.object({
  NEXT_PUBLIC_API_BASE_URL: z.url(),
  // URL pública del sitio, sin barra final: canonical, sitemap, Open Graph y JSON-LD. Es fija (no se
  // toma del request): leer el host volvería dinámicas las páginas y el header `Host` se puede falsear.
  NEXT_PUBLIC_SITE_URL: z.url(),
  // Portal del paciente/médico (SPA aparte). "Mis citas" traspasa la sesión a `/auth/callback`.
  NEXT_PUBLIC_PORTAL_URL: z.url(),
  NEXT_PUBLIC_CULQI_PUBLIC_KEY: z.string().min(1).optional(),
  // Llave RSA (pública) de Culqi: cifra los datos de la tarjeta antes de enviarlos a /v2/tokens.
  NEXT_PUBLIC_CULQI_RSA_ID: z.string().min(1).optional(),
  // Cuerpo base64 de la llave SPKI, sin las líneas BEGIN/END ni saltos de línea.
  NEXT_PUBLIC_CULQI_RSA_PUBLIC_KEY: z.string().min(1).optional(),
  // Client ID de Google (público). Si falta, el acceso con Google se oculta.
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().min(1).optional(),
  ),
  // API key de Geoapify (autocompletado de direcciones). Pública: se usa en el navegador y se
  // protege restringiéndola por referente HTTP en Geoapify. Si falta, el buscador muestra un aviso.
  NEXT_PUBLIC_GEOAPIFY_API_KEY: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().min(1).optional(),
  ),
});

// Next solo reemplaza accesos literales a `process.env.NEXT_PUBLIC_*`, por eso cada
// variable se lista explícitamente en vez de pasar `process.env` completo.
const parsed = schema.safeParse({
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_PORTAL_URL: process.env.NEXT_PUBLIC_PORTAL_URL,
  NEXT_PUBLIC_CULQI_PUBLIC_KEY: process.env.NEXT_PUBLIC_CULQI_PUBLIC_KEY,
  NEXT_PUBLIC_CULQI_RSA_ID: process.env.NEXT_PUBLIC_CULQI_RSA_ID,
  NEXT_PUBLIC_CULQI_RSA_PUBLIC_KEY: process.env.NEXT_PUBLIC_CULQI_RSA_PUBLIC_KEY,
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
  NEXT_PUBLIC_GEOAPIFY_API_KEY: process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY,
});

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Variables de entorno inválidas o faltantes:\n${details}`);
}

export const env = parsed.data;
