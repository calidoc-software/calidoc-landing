import type { SampleLocation } from "../types";

// Datos de prueba: sedes ficticias en Lima con precios inventados para validar varios pines a la vez.
export const SAMPLE_LOCATIONS: SampleLocation[] = [
  {
    id: "miraflores",
    name: "Sede de prueba · Miraflores",
    address: "Av. José Larco, Miraflores",
    lat: -12.1211,
    lng: -77.0297,
    price: 120,
  },
  {
    id: "san-isidro",
    name: "Sede de prueba · San Isidro",
    address: "Av. Javier Prado Oeste, San Isidro",
    lat: -12.0975,
    lng: -77.0365,
    price: 150,
  },
  {
    id: "surco",
    name: "Sede de prueba · Santiago de Surco",
    address: "Av. Primavera, Santiago de Surco",
    lat: -12.1121,
    lng: -76.9896,
    price: 95,
  },
  {
    id: "jesus-maria",
    name: "Sede de prueba · Jesús María",
    address: "Av. Salaverry, Jesús María",
    lat: -12.0789,
    lng: -77.0466,
    price: 80,
  },
  {
    id: "san-borja",
    name: "Sede de prueba · San Borja",
    address: "Av. San Borja Norte, San Borja",
    lat: -12.0905,
    lng: -76.9987,
    price: 135,
  },
  {
    id: "la-molina",
    name: "Sede de prueba · La Molina",
    address: "Av. La Molina, La Molina",
    lat: -12.0798,
    lng: -76.9436,
    price: 180,
  },
];
