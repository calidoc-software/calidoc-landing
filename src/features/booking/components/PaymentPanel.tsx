"use client";

import { ChevronLeft, CreditCard, Lock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import type { Money } from "@/features/doctors";
import { cn } from "@/shared/lib/utils/cn";
import { Button } from "@/shared/ui/Button";
import { Radio } from "@/shared/ui/Radio";
import { formatTotal } from "../lib/format";
import type { SavedCard } from "../types";

type PaymentPanelProps = {
  cards: SavedCard[];
  total: Money;
  /** Resumen de la cita y nota de pago protegido (Server Components). */
  summary: ReactNode;
  backHref: string;
  laterHref: string;
};

const linkClass =
  "inline-flex items-center gap-1 text-[0.9375rem] font-medium text-primary-500 transition-colors hover:text-primary-400 hover:underline active:text-primary-600";

const cardTypeLabel = { credit: "Crédito", debit: "Débito" } as const;

/** Marca de una tarjeta guardada en su recuadro de 42 × 36 px (Penpot 12). */
function SavedCardMark({ brand }: { brand: string }) {
  const name = brand.toLowerCase();
  return (
    <span className="grid h-9 w-10.5 shrink-0 place-items-center rounded-control border border-neutral-200 bg-white">
      {name.includes("visa") ? (
        <span className="text-sm font-semibold text-primary-800">VISA</span>
      ) : (
        <CreditCard
          aria-hidden="true"
          className={cn("size-5", name.includes("master") ? "text-accent-600" : "text-neutral-500")}
        />
      )}
    </span>
  );
}

/** Tarjeta nueva y Yape llevan su ilustración sin recuadro, en el mismo ancho que las guardadas. */
function NewCardMark() {
  return (
    <span className="flex w-10.5 shrink-0 justify-center">
      <Image src="/images/pagos/tarjeta.svg" alt="" width={40} height={29} />
    </span>
  );
}

function YapeMark() {
  return (
    <span className="flex w-10.5 shrink-0 justify-center">
      <Image src="/images/pagos/yape.png" alt="" width={30} height={38} />
    </span>
  );
}

function MethodOption({
  name,
  value,
  checked,
  onSelect,
  mark,
  title,
  detail,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: (value: string) => void;
  mark: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: el control es <Radio>, un input nativo.
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3.5 rounded-control border px-4 py-3.5 transition-colors duration-150 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary-500/30",
        checked
          ? "border-primary-500 bg-primary-50"
          : "border-neutral-200 bg-white hover:border-neutral-300",
      )}
    >
      {mark}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-medium text-neutral-900">{title}</span>
        <span className="block text-[0.8125rem] text-neutral-500">{detail}</span>
      </span>
      <Radio name={name} value={value} checked={checked} onChange={() => onSelect(value)} />
    </label>
  );
}

/**
 * Paso de pago (Penpot 12 y 13): medios de pago (tarjetas guardadas, tarjeta nueva y Yape) y la
 * tarjeta para pagar con el check de condiciones. El cobro con Culqi se conecta en el siguiente
 * paso: por ahora "Pagar" queda deshabilitado.
 */
export function PaymentPanel({ cards, total, summary, backHref, laterHref }: PaymentPanelProps) {
  const name = useId();
  const defaultCard = cards.find((card) => card.isDefault) ?? cards[0];
  const [method, setMethod] = useState<string | undefined>(
    defaultCard ? `card:${defaultCard.id}` : undefined,
  );
  const [accepted, setAccepted] = useState(Boolean(defaultCard));
  const hasCards = cards.length > 0;
  const amount = formatTotal(total);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-[1.875rem]">
      <div className="flex flex-col gap-6">
        <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:px-8 sm:py-7.5">
          <h2 className="text-2xl font-semibold text-neutral-900">Medios de pago</h2>
          <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
            Selecciona tu método de pago preferido.
          </p>

          <fieldset className="mt-6">
            <legend className="sr-only">Método de pago</legend>
            {hasCards && (
              <p className="mb-2.5 text-[0.9375rem] font-medium text-neutral-900">
                Tus tarjetas guardadas
              </p>
            )}
            <div className="flex flex-col gap-3">
              {cards.map((card) => (
                <MethodOption
                  key={card.id}
                  name={name}
                  value={`card:${card.id}`}
                  checked={method === `card:${card.id}`}
                  onSelect={setMethod}
                  mark={<SavedCardMark brand={card.brand} />}
                  title={card.alias ?? `${card.brand} terminada en ${card.last4}`}
                  detail={`Tarjeta guardada · ${cardTypeLabel[card.type]}`}
                />
              ))}
              <MethodOption
                name={name}
                value="new-card"
                checked={method === "new-card"}
                onSelect={setMethod}
                mark={<NewCardMark />}
                title={hasCards ? "Usar una nueva tarjeta" : "Tarjeta de crédito o débito"}
                detail={
                  hasCards ? "Crédito o débito" : "Visa, Mastercard y otras tarjetas habilitadas"
                }
              />
              <MethodOption
                name={name}
                value="yape"
                checked={method === "yape"}
                onSelect={setMethod}
                mark={<YapeMark />}
                title="Yape"
                detail="Paga desde tu celular"
              />
            </div>
          </fieldset>

          {!hasCards && (
            <div className="mt-7 flex items-start gap-3.5 rounded-control border border-neutral-200 bg-neutral-50 px-4 py-4">
              <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-neutral-500" />
              <div>
                <p className="text-[0.9375rem] font-medium text-neutral-900">
                  ¿Quieres ahorrar tiempo en tu próxima cita?
                </p>
                <p className="mt-0.5 text-sm text-neutral-500">
                  Puedes guardar tu tarjeta de forma opcional al pagar.
                </p>
              </div>
            </div>
          )}

          <p className="mt-8 flex items-center gap-2.5 text-[0.8125rem] text-neutral-500">
            <Lock aria-hidden="true" className="size-4.5" />
            Tus datos de pago son procesados por Culqi.
          </p>
        </section>
        <Link href={backHref} className={cn(linkClass, "self-start")}>
          <ChevronLeft aria-hidden="true" className="size-4" />
          Volver a los datos del paciente
        </Link>
      </div>

      <div className="flex flex-col gap-4">
        {summary}
        <section
          aria-label="Pagar la cita"
          className="rounded-xl border border-neutral-200 bg-white p-6"
        >
          <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] text-neutral-900">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded accent-primary-500"
            />
            Acepto las condiciones de reserva y cancelación.
          </label>
          {/* Pendiente (siguiente paso): cobro con Culqi según el método elegido. */}
          <Button size="lg" shape="control" disabled className="mt-7 w-full">
            Pagar {amount}
          </Button>
          <p className="mt-4 text-center text-[0.8125rem] text-neutral-500">Procesado por Culqi</p>
        </section>
        {/* <a> y no <Link>: /mis-citas pide un código de traspaso al portal en cada visita. */}
        <a href={laterHref} className={cn(linkClass, "self-center")}>
          Pagar más tarde desde Mis citas
        </a>
      </div>
    </div>
  );
}
