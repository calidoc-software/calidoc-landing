"use client";

import { ChevronLeft, CreditCard, Lock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useState, useTransition } from "react";
import type { Money } from "@/features/doctors";
import { cn } from "@/shared/lib/utils/cn";
import { Button } from "@/shared/ui/Button";
import { Radio } from "@/shared/ui/Radio";
import { type PayAppointmentInput, payAppointment } from "../actions/pay-appointment";
import {
  type CardErrors,
  type CardInput,
  digitsOnly,
  parseExpiry,
  validateCard,
} from "../lib/card";
import { createCardToken, isCardTokenizationAvailable } from "../lib/culqi-token";
import { formatTotal } from "../lib/format";
import type { SavedCard } from "../types";
import { CardFields } from "./CardFields";
import { YapeDialog } from "./YapeDialog";

const emptyCard: CardInput = { number: "", expiry: "", cvv: "" };

type PaymentPanelProps = {
  appointmentId: string;
  paymentId: string;
  /** Correo del paciente: Culqi lo pide al tokenizar (no se muestra en el formulario). */
  email: string;
  cards: SavedCard[];
  total: Money;
  /** Resumen de la cita y nota de pago protegido (Server Components). */
  summary: ReactNode;
  backHref: string;
  laterHref: string;
  /** A dónde ir con el pago aprobado. */
  confirmationHref: string;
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
 * Paso de pago (Penpot 12 a 15): medios de pago (tarjetas guardadas, tarjeta nueva y Yape) y la
 * tarjeta para pagar con el check de condiciones. El botón de la derecha paga con la tarjeta guardada
 * o con la nueva: esta se valida aquí y se tokeniza cifrada directo contra Culqi, así que los datos
 * de la tarjeta nunca llegan a Calidoc. Yape se paga desde su modal, con el celular y el código.
 */
export function PaymentPanel({
  appointmentId,
  paymentId,
  email,
  cards,
  total,
  summary,
  backHref,
  laterHref,
  confirmationHref,
}: PaymentPanelProps) {
  const name = useId();
  const router = useRouter();
  const defaultCard = cards.find((card) => card.isDefault) ?? cards[0];
  const [method, setMethod] = useState<string | undefined>(
    defaultCard ? `card:${defaultCard.id}` : undefined,
  );
  const [view, setView] = useState<"methods" | "card">("methods");
  const [accepted, setAccepted] = useState(Boolean(defaultCard));
  const [saveCard, setSaveCard] = useState(false);
  const [card, setCard] = useState<CardInput>(emptyCard);
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const [error, setError] = useState<string>();
  const [paying, startPaying] = useTransition();
  const [yapeOpen, setYapeOpen] = useState(false);
  const hasCards = cards.length > 0;
  const amount = formatTotal(total);
  const savedCardId = method?.startsWith("card:") ? method.slice(5) : undefined;
  const newCardAvailable = isCardTokenizationAvailable();
  const isYape = view === "methods" && method === "yape";
  const canPay = accepted && !paying && (Boolean(savedCardId) || view === "card" || isYape);

  function selectMethod(value: string) {
    setError(undefined);
    setMethod(value);
    if (value === "new-card") setView("card");
    if (value === "yape") setYapeOpen(true);
  }

  /** Cobra la cita; devuelve el mensaje de error si el pago no se aprobó. */
  async function charge(input: PayAppointmentInput["method"]) {
    const result = await payAppointment({ appointmentId, paymentId, method: input });
    if (result.ok) {
      router.replace(confirmationHref);
      return undefined;
    }
    if (result.closed) router.refresh();
    return result.message;
  }

  function pay() {
    setError(undefined);
    if (isYape) {
      setYapeOpen(true);
      return;
    }
    if (view !== "card") {
      if (savedCardId) {
        startPaying(async () => {
          setError(await charge({ type: "saved-card", savedCardId }));
        });
      }
      return;
    }

    const errors = validateCard(card);
    setCardErrors(errors);
    const expiry = parseExpiry(card.expiry);
    if (Object.keys(errors).length > 0 || !expiry) return;

    startPaying(async () => {
      const token = await createCardToken({
        number: digitsOnly(card.number),
        cvv: card.cvv,
        month: expiry.month,
        year: expiry.year,
        email,
      });
      if (!token.ok) {
        setError(token.message);
        return;
      }
      // El token es de un solo uso: el CVV no se conserva para un segundo intento.
      setCard((current) => ({ ...current, cvv: "" }));
      setError(await charge({ type: "new-card", cardToken: token.token, saveCard }));
    });
  }

  const methodsView = (
    <>
      <h2 className="text-2xl font-semibold text-neutral-900">Medios de pago</h2>
      <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
        Selecciona tu método de pago preferido.
      </p>

      <fieldset className="mt-6" disabled={paying}>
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
              onSelect={selectMethod}
              mark={<SavedCardMark brand={card.brand} />}
              title={card.alias ?? `${card.brand} terminada en ${card.last4}`}
              detail={`Tarjeta guardada · ${cardTypeLabel[card.type]}`}
            />
          ))}
          <MethodOption
            name={name}
            value="new-card"
            checked={method === "new-card"}
            onSelect={selectMethod}
            mark={<NewCardMark />}
            title={hasCards ? "Usar una nueva tarjeta" : "Tarjeta de crédito o débito"}
            detail={hasCards ? "Crédito o débito" : "Visa, Mastercard y otras tarjetas habilitadas"}
          />
          <MethodOption
            name={name}
            value="yape"
            checked={method === "yape"}
            onSelect={selectMethod}
            mark={<YapeMark />}
            title="Yape"
            detail="Paga desde tu celular"
          />
        </div>
      </fieldset>

      {method === "yape" && (
        <button
          type="button"
          onClick={() => setYapeOpen(true)}
          className="mt-4 w-full rounded-control border border-neutral-200 bg-neutral-50 px-4 py-4 text-left text-[0.9375rem] text-neutral-700 transition-colors hover:border-neutral-300"
        >
          Completa la autorización en el cuadro de pago.
        </button>
      )}

      {!hasCards && method !== "yape" && (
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
        Procesamos tu pago de forma segura.
      </p>
    </>
  );

  const cardView = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-2xl font-semibold text-neutral-900">Paga con tarjeta</h2>
        <button
          type="button"
          onClick={() => {
            setView("methods");
            setMethod(defaultCard ? `card:${defaultCard.id}` : undefined);
          }}
          disabled={paying}
          className="text-sm font-medium text-primary-500 hover:text-primary-400 hover:underline"
        >
          Cambiar medio de pago
        </button>
      </div>
      <p className="mt-1.5 text-[0.9375rem] text-neutral-500">
        Ingresa los datos de tu tarjeta de crédito o débito.
      </p>

      <div className="mt-6 rounded-control border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
        {newCardAvailable ? (
          <CardFields
            value={card}
            errors={cardErrors}
            disabled={paying}
            onChange={(next) => {
              setCard(next);
              // El error de un campo se limpia en cuanto el paciente lo corrige.
              setCardErrors((current) =>
                Object.fromEntries(
                  Object.entries(current).filter(
                    ([field]) => next[field as keyof CardInput] === card[field as keyof CardInput],
                  ),
                ),
              );
            }}
          />
        ) : (
          <p role="alert" className="text-sm font-medium text-error-600">
            El pago con tarjeta nueva no está disponible en este momento.
          </p>
        )}
        <p className="mt-4 text-xs text-neutral-500">
          Tus datos viajan cifrados directo a Culqi; Calidoc no los recibe ni los guarda.
        </p>
      </div>

      <label className="mt-6 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={saveCard}
          onChange={(event) => setSaveCard(event.target.checked)}
          disabled={paying}
          className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded accent-primary-500"
        />
        <span>
          <span className="block text-[0.9375rem] text-neutral-900">
            Guardar esta tarjeta para futuras reservas
          </span>
          <span className="mt-0.5 block text-[0.8125rem] text-neutral-500">
            Opcional. Podrás eliminarla desde tu perfil.
          </span>
        </span>
      </label>

      <p className="mt-8 flex items-center gap-2.5 text-[0.8125rem] text-neutral-500">
        <Lock aria-hidden="true" className="size-4.5" />
        Pago protegido y sujeto a verificación del banco.
      </p>
    </>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-[1.875rem]">
      <div className="flex flex-col gap-6">
        <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:px-8 sm:py-7.5">
          {view === "card" ? cardView : methodsView}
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
              disabled={paying}
              className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded accent-primary-500"
            />
            Acepto las condiciones de reserva y cancelación.
          </label>
          {error && (
            <p
              role="alert"
              className="mt-5 rounded-control bg-error/10 px-3.5 py-2.5 text-sm font-medium text-error-600"
            >
              {error}
            </p>
          )}
          <Button
            size="lg"
            shape="control"
            disabled={!canPay || (view === "card" && !newCardAvailable)}
            aria-busy={paying}
            onClick={pay}
            className="mt-7 w-full"
          >
            {paying
              ? "Procesando pago…"
              : isYape
                ? `Pagar con Yape · ${amount}`
                : `Pagar ${amount}`}
          </Button>
          <p className="mt-4 text-center text-[0.8125rem] text-neutral-500">
            Procesamos tu pago de forma segura.
          </p>
        </section>
        {/* <a> y no <Link>: /mis-citas pide un código de traspaso al portal en cada visita. */}
        <a href={laterHref} className={cn(linkClass, "self-center")}>
          Pagar más tarde desde Mis citas
        </a>
      </div>

      {yapeOpen && (
        <YapeDialog
          total={total}
          accepted={accepted}
          onAcceptedChange={setAccepted}
          onPay={(yapeToken) => charge({ type: "yape", yapeToken })}
          onClose={() => setYapeOpen(false)}
        />
      )}
    </div>
  );
}
