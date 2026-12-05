import { ERI_KARAI, ERI_PLACES, NEIGHBOURHOOD, PLACES } from "./places";

/**
 * Cities and their neighbourhoods. A city is one continuous map shared by
 * everyone in it; neighbourhoods are districts of that map with their own
 * names, places and goals. Adding a city means adding its layout and an
 * entry here.
 */

export interface NeighbourhoodDef {
  id: string;
  name: string;
  city: string;
  tagline: string;
  /** World x range the neighbourhood covers (z spans the whole city). */
  minX: number;
  maxX: number;
  places: readonly string[];
}

export interface CityDef {
  id: string;
  name: string;
  region: string;
  /** World bounds of the playable area. */
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  neighbourhoods: readonly string[];
}

export const NEIGHBOURHOODS: readonly NeighbourhoodDef[] = [
  {
    id: "thiru-nagar",
    name: NEIGHBOURHOOD,
    city: "chennai",
    tagline: "Temple streets, a busy park and the Bharathi Street shops.",
    minX: -80,
    maxX: 75,
    places: PLACES,
  },
  {
    id: "eri-karai",
    name: ERI_KARAI,
    city: "chennai",
    tagline: "The lake, the morning market and the bus stand.",
    minX: 75,
    maxX: 230,
    places: ERI_PLACES,
  },
];

export const CITIES: readonly CityDef[] = [
  {
    id: "chennai",
    name: "Chennai",
    region: "Tamil Nadu",
    bounds: { minX: -80, maxX: 230, minZ: -80, maxZ: 80 },
    neighbourhoods: ["thiru-nagar", "eri-karai"],
  },
];

export const CURRENT_CITY = CITIES[0];

export function neighbourhoodById(id: string): NeighbourhoodDef | undefined {
  return NEIGHBOURHOODS.find((n) => n.id === id);
}

/** The neighbourhood a world position is in. Nehru Street (x = 75) belongs to Thiru Nagar. */
export function neighbourhoodAt(x: number): NeighbourhoodDef {
  return NEIGHBOURHOODS.find((n) => x <= n.maxX) ?? NEIGHBOURHOODS[NEIGHBOURHOODS.length - 1];
}
