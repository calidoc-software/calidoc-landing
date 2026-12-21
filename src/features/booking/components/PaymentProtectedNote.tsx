import { ShieldCheck } from "lucide-react";

/** Garantía de reembolso de Calidoc (política vigente): el pago se retiene hasta la atención. */
export function PaymentProtectedNote() {
  return (
    <aside className="flex gap-3 rounded-xl border border-secondary-100 bg-secondary-50 p-5">
      <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-secondary-600" />
      <div>
        <p className="text-base font-semibold text-secondary-700">Tu pago está protegido</p>
        <p className="mt-1 text-sm text-secondary-700">
          Guardamos tu pago hasta la atención. Si el especialista no te atiende, te devolvemos el
          100%.
        </p>
      </div>
    </aside>
  );
}
