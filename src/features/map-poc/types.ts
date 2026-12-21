export type Coordinates = { lat: number; lng: number };

export type AddressSuggestion = {
  id: string;
  title: string;
  subtitle: string;
  formatted: string;
  coordinates: Coordinates;
};

export type SampleLocation = Coordinates & {
  id: string;
  name: string;
  address: string;
  /** Precio de consulta en soles (dato de prueba). */
  price: number;
};
