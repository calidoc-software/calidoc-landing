import type { Metadata } from "next";
import { MapPoc } from "@/features/map-poc";
import { Container } from "@/shared/layout/Container";

export const metadata: Metadata = {
  title: "POC de mapas — Calidoc",
  robots: { index: false, follow: false },
};

export default function MapPocPage() {
  return (
    <div className="bg-neutral-50">
      <Container className="py-8 lg:py-10">
        <p className="text-sm font-semibold text-tertiary-700">Prueba de concepto</p>
        <h1 className="mt-1 text-[1.75rem] text-neutral-900">Mapa de ubicaciones</h1>
        <p className="mt-2 max-w-2xl text-neutral-500">
          MapLibre con OpenFreeMap y búsqueda de direcciones de Geoapify. No se conecta al backend:
          la ubicación se guarda solo en este navegador.
        </p>
        <MapPoc />
      </Container>
    </div>
  );
}
