import type { Map as MapLibreMap } from "maplibre-gl";

// Paleta cartográfica inspirada en Google Maps sobre el estilo Liberty de OpenFreeMap (que pinta
// las vías en amarillo/naranja). Son colores del mapa, no de la UI: MapLibre dibuja en WebGL y no
// puede leer los tokens CSS del tema, por eso van como valores sueltos solo en este archivo.
const LAND = "#f3f1ec";
const RESIDENTIAL = "#eeece6";
const BUILDING = "#e6e3dd";
const BUILDING_OUTLINE = "#dcd8d1";
const PARK = "#cdeac3";
const WOOD = "#c3e4b6";
const SAND = "#f4eedc";
const WATER = "#90d5ef";
const WATER_LABEL = "#3d7fa8";
const ROAD = "#ffffff";
const ROAD_CASING = "#dddad3";
const HIGHWAY = "#b4c2d6";
const HIGHWAY_CASING = "#97a7bd";
const RAIL = "#c6c8cc";
const LABEL = "#3c4043";
const ROAD_LABEL = "#5f6368";
const POI_LABEL = "#70757a";

type PaintProperty = Parameters<MapLibreMap["setPaintProperty"]>[1];
type Rule = { match: RegExp; paint: Partial<Record<PaintProperty, string | number>> };

// Una propiedad solo vale para su tipo de capa (line-color en una capa de texto rompe el render).
const PAINT_PREFIX: Record<string, string> = {
  background: "background-",
  fill: "fill-",
  "fill-extrusion": "fill-extrusion-",
  line: "line-",
  symbol: "text-",
};

function appliesTo(layerType: string, property: string) {
  const prefix = PAINT_PREFIX[layerType];
  if (!prefix || !property.startsWith(prefix)) return false;
  return layerType !== "fill" || !property.startsWith("fill-extrusion-");
}

// Se aplica la primera regla que coincide con el id de la capa (el orden importa).
const RULES: Rule[] = [
  { match: /^background$/, paint: { "background-color": LAND } },
  { match: /^landuse_residential$/, paint: { "fill-color": RESIDENTIAL, "fill-opacity": 1 } },
  { match: /^park$/, paint: { "fill-color": PARK } },
  { match: /^park_outline$/, paint: { "line-color": PARK } },
  { match: /^landcover_(wood|grass)$/, paint: { "fill-color": WOOD } },
  { match: /^landcover_sand$/, paint: { "fill-color": SAND } },
  { match: /^landuse_(pitch|track|cemetery)$/, paint: { "fill-color": PARK } },
  { match: /^landuse_hospital$/, paint: { "fill-color": "#f9e3e1" } },
  { match: /^landuse_school$/, paint: { "fill-color": "#ecebe1" } },
  { match: /^water$/, paint: { "fill-color": WATER } },
  { match: /^waterway_/, paint: { "line-color": WATER } },
  { match: /^aeroway_fill$/, paint: { "fill-color": RESIDENTIAL } },
  { match: /^aeroway_/, paint: { "line-color": ROAD } },
  { match: /_motorway(_link)?_casing$/, paint: { "line-color": HIGHWAY_CASING } },
  { match: /^(road|bridge|tunnel)_motorway(_link)?$/, paint: { "line-color": HIGHWAY } },
  { match: /_casing$/, paint: { "line-color": ROAD_CASING } },
  {
    match:
      /^(road|bridge|tunnel)_(link|secondary_tertiary|trunk_primary|minor|street|service_track)$/,
    paint: { "line-color": ROAD },
  },
  { match: /_rail(_hatching)?$/, paint: { "line-color": RAIL } },
  {
    match: /^building$/,
    paint: { "fill-color": BUILDING, "fill-outline-color": BUILDING_OUTLINE },
  },
  { match: /^water_name_/, paint: { "text-color": WATER_LABEL } },
  { match: /^waterway_line_label$/, paint: { "text-color": WATER_LABEL } },
  { match: /^highway-name-/, paint: { "text-color": ROAD_LABEL } },
  { match: /^poi_r/, paint: { "text-color": POI_LABEL } },
  { match: /^(label_|airport$)/, paint: { "text-color": LABEL } },
];

export function applyMapTheme(map: MapLibreMap) {
  // Edificios en 3D: oscurecen la vista plana; como en Google, solo se dejan los edificios planos.
  if (map.getLayer("building-3d")) map.setLayoutProperty("building-3d", "visibility", "none");

  for (const layer of map.getStyle().layers) {
    const rule = RULES.find(({ match }) => match.test(layer.id));
    if (rule) {
      for (const [property, value] of Object.entries(rule.paint)) {
        if (appliesTo(layer.type, property)) {
          map.setPaintProperty(layer.id, property as PaintProperty, value);
        }
      }
    }

    // Liberty prioriza el nombre en inglés ("Jose Pardo Avenue"): se usa el español y, si no
    // existe, el nombre local de OpenStreetMap.
    if (layer.type === "symbol") {
      const field = map.getLayoutProperty(layer.id, "text-field");
      if (JSON.stringify(field)?.includes('"name_en"')) {
        map.setLayoutProperty(layer.id, "text-field", [
          "coalesce",
          ["get", "name:es"],
          ["get", "name"],
        ]);
      }
    }
  }
}
