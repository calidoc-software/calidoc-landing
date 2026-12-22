import "server-only";
import { api } from "@/shared/lib/api";

type PaymentChargeDto = {
  appointmentPaymentId: string;
  status: string;
  gatewayChargeId: string;
  paymentMethod: string;
  savedPaymentMethodId: string | null;
};

const paymentPath = (appointmentId: string, method: string) =>
  `/appointments/${encodeURIComponent(appointmentId)}/payment/${method}`;

/** Cobra la cita con el token de Culqi de una tarjeta nueva; con `saveCard` la guarda. */
export async function payWithNewCard(
  token: string,
  data: { appointmentId: string; paymentId: string; cardToken: string; saveCard: boolean },
): Promise<string> {
  const charge = await api.post<PaymentChargeDto>(
    paymentPath(data.appointmentId, "card"),
    { appointmentPaymentId: data.paymentId, token: data.cardToken, saveCard: data.saveCard },
    { token },
  );
  return charge.status;
}

/** Cobra la cita con una tarjeta guardada del paciente. */
export async function payWithSavedCard(
  token: string,
  data: { appointmentId: string; paymentId: string; savedCardId: string },
): Promise<string> {
  const charge = await api.post<PaymentChargeDto>(
    paymentPath(data.appointmentId, "saved-card"),
    { appointmentPaymentId: data.paymentId, savedCardId: data.savedCardId },
    { token },
  );
  return charge.status;
}

/** Cobra la cita con el token de Culqi de Yape (`ype_…`), creado con el celular y el código. */
export async function payWithYape(
  token: string,
  data: { appointmentId: string; paymentId: string; yapeToken: string },
): Promise<string> {
  const charge = await api.post<PaymentChargeDto>(
    paymentPath(data.appointmentId, "yape"),
    { appointmentPaymentId: data.paymentId, token: data.yapeToken },
    { token },
  );
  return charge.status;
}
