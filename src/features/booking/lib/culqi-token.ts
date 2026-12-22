import { env } from "@/shared/lib/env";

const TOKENS_URL = "https://secure.culqi.com/v2/tokens";

export type CardTokenRequest = {
  /** Solo dígitos. */
  number: string;
  cvv: string;
  /** `"09"`. */
  month: string;
  /** `"2030"`. */
  year: string;
  email: string;
};

export type TokenResult = { ok: true; token: string } | { ok: false; message: string };

const GENERIC_ERROR = "No pudimos validar tu tarjeta. Revisa los datos e inténtalo de nuevo.";

/** El pago con tarjeta nueva solo se ofrece si están las tres llaves públicas de Culqi. */
export const isCardTokenizationAvailable = () =>
  Boolean(
    env.NEXT_PUBLIC_CULQI_PUBLIC_KEY &&
      env.NEXT_PUBLIC_CULQI_RSA_ID &&
      env.NEXT_PUBLIC_CULQI_RSA_PUBLIC_KEY,
  );

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

/**
 * Cifrado híbrido de Culqi (Desarrollo → RSA Keys): el JSON de la tarjeta va con AES-256-GCM, y la
 * llave AES y el IV con RSA-OAEP SHA-256. Se envía solo el texto cifrado, sin los 16 bytes del tag
 * de GCM, igual que el ejemplo publicado por Culqi (validado contra su entorno de integración).
 */
async function encryptPayload(payload: object, rsaPublicKey: string) {
  const der = Uint8Array.from(atob(rsaPublicKey), (char) => char.charCodeAt(0));
  const rsa = await crypto.subtle.importKey(
    "spki",
    der,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"],
  );
  const key = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(16));
  try {
    const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
    const [cipher, encryptedKey, encryptedIv] = await Promise.all([
      crypto.subtle.encrypt(
        { name: "AES-GCM", iv, tagLength: 128 },
        aes,
        new TextEncoder().encode(JSON.stringify(payload)),
      ),
      crypto.subtle.encrypt("RSA-OAEP", rsa, key),
      crypto.subtle.encrypt("RSA-OAEP", rsa, iv),
    ]);
    return {
      encrypted_data: toBase64(new Uint8Array(cipher, 0, cipher.byteLength - 16)),
      encrypted_key: toBase64(new Uint8Array(encryptedKey)),
      encrypted_iv: toBase64(new Uint8Array(encryptedIv)),
    };
  } finally {
    key.fill(0);
    iv.fill(0);
  }
}

/**
 * Tokeniza una tarjeta directo contra Culqi desde el navegador: los datos viajan cifrados a
 * Culqi y nunca pasan por Calidoc. Devuelve un token `tkn_…` de un solo uso (vence en 5 minutos).
 */
export async function createCardToken(card: CardTokenRequest): Promise<TokenResult> {
  const publicKey = env.NEXT_PUBLIC_CULQI_PUBLIC_KEY;
  const rsaId = env.NEXT_PUBLIC_CULQI_RSA_ID;
  const rsaPublicKey = env.NEXT_PUBLIC_CULQI_RSA_PUBLIC_KEY;
  if (!publicKey || !rsaId || !rsaPublicKey || !globalThis.crypto?.subtle) {
    return { ok: false, message: "El pago con tarjeta no está disponible en este momento." };
  }

  try {
    const body = await encryptPayload(
      {
        card_number: card.number,
        cvv: card.cvv,
        expiration_month: card.month,
        expiration_year: card.year,
        email: card.email,
      },
      rsaPublicKey,
    );
    const response = await fetch(TOKENS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${publicKey}`,
        "Content-Type": "application/json",
        "x-culqi-rsa-id": rsaId,
      },
      body: JSON.stringify(body),
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await response.json().catch(() => null)) as {
      object?: string;
      id?: string;
      user_message?: string;
    } | null;

    if (response.ok && data?.object === "token" && data.id?.startsWith("tkn_")) {
      return { ok: true, token: data.id };
    }
    return { ok: false, message: data?.user_message ?? GENERIC_ERROR };
  } catch {
    return {
      ok: false,
      message: "No pudimos conectar con el procesador de pagos. Revisa tu conexión.",
    };
  }
}

export type YapeTokenRequest = {
  /** Celular de 9 dígitos, sin +51. */
  phone: string;
  /** Código de aprobación de 6 dígitos que genera la app de Yape (vence en 2 minutos). */
  otp: string;
  /** En soles; Culqi lo pide en céntimos. */
  amount: number;
};

/**
 * Tokeniza un pago con Yape directo contra Culqi (`/v2/tokens/yape`, llave pública, sin cifrado
 * RSA). Devuelve un token `ype_…` de un solo uso; el celular y el código no pasan por Calidoc.
 */
export async function createYapeToken(yape: YapeTokenRequest): Promise<TokenResult> {
  const publicKey = env.NEXT_PUBLIC_CULQI_PUBLIC_KEY;
  if (!publicKey) {
    return { ok: false, message: "El pago con Yape no está disponible en este momento." };
  }

  try {
    const response = await fetch(`${TOKENS_URL}/yape`, {
      method: "POST",
      headers: { Authorization: `Bearer ${publicKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        number_phone: yape.phone,
        otp: yape.otp,
        amount: String(Math.round(yape.amount * 100)),
      }),
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await response.json().catch(() => null)) as {
      object?: string;
      id?: string;
      user_message?: string;
    } | null;

    if (response.ok && data?.object === "token" && data.id?.startsWith("ype_")) {
      return { ok: true, token: data.id };
    }
    return {
      ok: false,
      message:
        data?.user_message ??
        "No pudimos validar el pago con Yape. Revisa el celular y genera un nuevo código.",
    };
  } catch {
    return {
      ok: false,
      message: "No pudimos conectar con el procesador de pagos. Revisa tu conexión.",
    };
  }
}
