"use client";

import { CreditCard } from "lucide-react";
import { TextField } from "@/shared/ui/TextField";
import {
  type CardBrand,
  type CardErrors,
  type CardInput,
  cvvLength,
  detectBrand,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
} from "../lib/card";

const brandLabel: Record<CardBrand, string> = {
  visa: "VISA",
  mastercard: "Mastercard",
  amex: "Amex",
  diners: "Diners",
};

function BrandMark({ brand }: { brand?: CardBrand }) {
  return (
    <span className="pointer-events-none flex h-full items-center pr-2.5">
      {brand ? (
        <span className="text-xs font-semibold text-primary-800">{brandLabel[brand]}</span>
      ) : (
        <CreditCard aria-hidden="true" className="size-5 text-neutral-400" />
      )}
    </span>
  );
}

type CardFieldsProps = {
  value: CardInput;
  errors: CardErrors;
  disabled?: boolean;
  onChange: (value: CardInput) => void;
};

/**
 * Campos de la tarjeta nueva (Penpot 14). Solo dan formato mientras se escribe; la validación
 * completa corre al pagar. Los datos se tokenizan contra Culqi y no se guardan en ningún lado.
 */
export function CardFields({ value, errors, disabled, onChange }: CardFieldsProps) {
  const brand = detectBrand(value.number);
  const set = (field: keyof CardInput, next: string) => onChange({ ...value, [field]: next });

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-4">
      <legend className="sr-only">Datos de la tarjeta</legend>
      <TextField
        label="Número de tarjeta"
        name="cc-number"
        autoComplete="cc-number"
        inputMode="numeric"
        placeholder="1234 5678 9012 3456"
        value={value.number}
        error={errors.number}
        trailing={<BrandMark brand={brand} />}
        onChange={(event) => set("number", formatCardNumber(event.target.value))}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Vencimiento"
          name="cc-exp"
          autoComplete="cc-exp"
          inputMode="numeric"
          placeholder="MM/AA"
          value={value.expiry}
          error={errors.expiry}
          onChange={(event) => set("expiry", formatExpiry(event.target.value))}
        />
        <TextField
          label="Código de seguridad"
          name="cc-csc"
          autoComplete="cc-csc"
          inputMode="numeric"
          placeholder={brand === "amex" ? "4 dígitos" : "CVV"}
          value={value.cvv}
          error={errors.cvv}
          onChange={(event) =>
            set("cvv", digitsOnly(event.target.value).slice(0, cvvLength(brand)))
          }
        />
      </div>
    </fieldset>
  );
}
