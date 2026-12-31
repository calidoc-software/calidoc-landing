import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { cacheTagValues } from "@/shared/config/cache-tags";
import { serverEnv } from "@/shared/lib/env.server";

/**
 * Webhook de revalidación bajo demanda (ISR): calidoc-api lo llama cuando cambian datos que la landing
 * guarda en caché, para que las páginas se regeneren sin esperar a que venza su tiempo (1 h).
 *
 *   POST /api/revalidate
 *   Authorization: Bearer <REVALIDATE_SECRET>
 *   { "tags": ["specialties"] }
 *
 * Solo acepta los tags de `shared/config/cache-tags.ts`: uno desconocido es un 400, para que
 * calidoc-api detecte de inmediato un tag mal escrito en vez de revalidar nada en silencio.
 *
 * Con `{ expire: 0 }` el dato expira de inmediato: la siguiente visita ya regenera la página con la
 * API, sin servir la versión anterior. La regeneración la dispara esa visita, no esta llamada.
 */
const bodySchema = z.object({
  tags: z.array(z.enum(cacheTagValues)).min(1).max(20),
});

function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  const given = Buffer.from(token);
  const expected = Buffer.from(secret);
  // Comparación en tiempo constante: no revela cuántos caracteres coinciden.
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: Request) {
  const secret = serverEnv.REVALIDATE_SECRET;
  if (!secret) {
    return Response.json({ error: "Revalidación no configurada." }, { status: 503 });
  }
  if (!isAuthorized(request, secret)) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json(
      {
        error: "Cuerpo inválido: se espera { tags: [...] } con tags conocidos.",
        tags: cacheTagValues,
      },
      { status: 400 },
    );
  }

  const tags = [...new Set(body.data.tags)];
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: true, tags, now: Date.now() });
}
