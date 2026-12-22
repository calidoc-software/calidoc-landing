/** Validación y formato de los campos de tarjeta del formulario propio. Sin dependencias. */

export type CardBrand = "visa" | "mastercard" | "amex" | "diners";

export type CardInput = {
  number: string;
  /** `MM/AA`. */
  expiry: string;
  cvv: string;
};

export type CardErrors = Partial<Record<keyof CardInput, string>>;

export const digitsOnly = (value: string) => value.replace(/\D/g, "");

export function detectBrand(number: string): CardBrand | undefined {
  const digits = digitsOnly(number);
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return "mastercard";
  if (/^3[47]/.test(digits)) return "amex";
  if (/^3(0[0-5]|[68])/.test(digits)) return "diners";
  return undefined;
}

const numberLength = (brand?: CardBrand) => (brand === "amex" ? 15 : brand === "diners" ? 14 : 16);

export const cvvLength = (brand?: CardBrand) => (brand === "amex" ? 4 : 3);

/** `4111 1111 1111 1111`; Amex `3712 121212 12122` y Diners `3600 121212 1210`. */
export function formatCardNumber(value: string) {
  const brand = detectBrand(value);
  const digits = digitsOnly(value).slice(0, numberLength(brand));
  const groups = brand === "amex" || brand === "diners" ? [4, 6, 5] : [4, 4, 4, 4];
  const parts: string[] = [];
  let start = 0;
  for (const size of groups) {
    if (start >= digits.length) break;
    parts.push(digits.slice(start, start + size));
    start += size;
  }
  return parts.join(" ");
}

/** Agrega la barra al escribir: `0930` → `09/30`. */
export function formatExpiry(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function passesLuhn(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/** Mes y año en el formato que pide Culqi (`"09"`, `"2030"`), o undefined si no es válido. */
export function parseExpiry(expiry: string) {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return undefined;
  const month = Number(match[1]);
  if (month < 1 || month > 12) return undefined;
  return { month: match[1], year: `20${match[2]}` };
}

export function validateCard(card: CardInput, now = new Date()): CardErrors {
  const errors: CardErrors = {};
  const brand = detectBrand(card.number);
  const digits = digitsOnly(card.number);

  if (!digits) errors.number = "Ingresa el número de tarjeta.";
  else if (digits.length !== numberLength(brand) || !passesLuhn(digits))
    errors.number = "Revisa el número de tarjeta.";

  const expiry = parseExpiry(card.expiry);
  if (!expiry) errors.expiry = "Usa el formato MM/AA.";
  else {
    // La tarjeta vale hasta el último día del mes de vencimiento.
    const endOfMonth = new Date(Number(expiry.year), Number(expiry.month), 1);
    if (endOfMonth <= now) errors.expiry = "La tarjeta está vencida.";
  }

  if (digitsOnly(card.cvv).length !== cvvLength(brand))
    errors.cvv = `Ingresa los ${cvvLength(brand)} dígitos del reverso.`;

  return errors;
}
