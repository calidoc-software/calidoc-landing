"use server";

import { z } from "zod";
import { ClientErrorCode, tryApi } from "@/shared/lib/api";
import { getSessionTokens } from "@/shared/lib/auth/server-tokens";
import { payWithNewCard, payWithSavedCard } from "../api/payments";
import { BookingErrorCode } from "../error-codes";

export type PayAppointmentResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      /** La reserva ya no admite pago (venció o ya se pagó): hay que refrescar la página. */
      closed?: boolean;
    };

const payInputSchema = z.object({
  appointmentId: z.string().min(1),
  paymentId: z.string().min(1),
  method: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("new-card"),
      // Token de Culqi de una tarjeta: `tkn_…`. Los datos de la tarjeta nunca llegan aquí.
      cardToken: z.string().startsWith("tkn_"),
      saveCard: z.boolean(),
    }),
    z.object({ type: z.literal("saved-card"), savedCardId: z.string().min(1) }),
  ]),
});

export type PayAppointmentInput = z.infer<typeof payInputSchema>;

const NETWORK_CODES: string[] = [ClientErrorCode.Network, ClientErrorCode.Timeout];

/** Cobra la cita con tarjeta (nueva o guardada). Solo `Captured` cuenta como pago aprobado. */
export async function payAppointment(input: PayAppointmentInput): Promise<PayAppointmentResult> {
  const parsed = payInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "No pudimos procesar el pago. Inténtalo de nuevo." };
  }
  const session = await getSessionTokens();
  if (!session) return { ok: false, message: "Tu sesión expiró. Vuelve a ingresar para pagar." };

  const { appointmentId, paymentId, method } = parsed.data;
  const result = await tryApi(
    method.type === "new-card"
      ? payWithNewCard(session.accessToken, {
          appointmentId,
          paymentId,
          cardToken: method.cardToken,
          saveCard: method.saveCard,
        })
      : payWithSavedCard(session.accessToken, {
          appointmentId,
          paymentId,
          savedCardId: method.savedCardId,
        }),
  );

  if (result.ok) {
    return result.data === "Captured"
      ? { ok: true }
      : {
          ok: false,
          message: "Tu banco no confirmó el pago. Revisa tus datos o usa otra tarjeta.",
        };
  }

  const { code, status, detail } = result.error;
  if (code === BookingErrorCode.PaymentDeclined) {
    // El mensaje viene de Culqi y está pensado para el usuario ("Tu tarjeta no tiene fondos…").
    return { ok: false, message: detail || "Tu tarjeta fue rechazada. Prueba con otra tarjeta." };
  }
  if (status === 404 || status === 409) {
    return {
      ok: false,
      closed: true,
      message: "Esta reserva ya no admite pago. Puede que el plazo haya terminado.",
    };
  }
  if (NETWORK_CODES.includes(code) || status === 502) {
    return {
      ok: false,
      message: "No pudimos conectar con la pasarela de pago. Inténtalo de nuevo en unos segundos.",
    };
  }
  return { ok: false, message: "No pudimos procesar el pago. Inténtalo de nuevo." };
}
