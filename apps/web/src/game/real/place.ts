import { DEFAULT_CITY, playCityById, tileFor, type LatLon, type TileId } from "@civic/shared";

/** A real place to play: where the player starts and the map area around it. */
export interface RealPlace extends LatLon {
  /** What to call where the player starts, e.g. "T. Nagar". */
  name: string;
  /** The city, e.g. "Chennai". */
  city: string;
  tile: TileId;
}

export function placeAt(p: LatLon, name: string, city: string): RealPlace {
  return { lat: p.lat, lon: p.lon, name, city, tile: tileFor(p) };
}

/**
 * The real place asked for in the address bar, if any: `?place=<city id>`
 * (e.g. ?place=chennai) or `?at=<lat>,<lon>`. Without either, the game
 * opens in the story city. (Phase 3 replaces this with a place picker.)
 */
export function placeFromUrl(search = typeof window === "undefined" ? "" : window.location.search): RealPlace | null {
  const params = new URLSearchParams(search);
  const id = params.get("place");
  if (id) {
    const city = playCityById(id) ?? (id === "default" ? DEFAULT_CITY : undefined);
    if (city) return placeAt(city, city.start, city.name);
  }
  const at = params.get("at")?.split(",").map(Number);
  if (at && at.length === 2 && at.every(Number.isFinite) && Math.abs(at[0]) <= 85 && Math.abs(at[1]) <= 180) {
    return placeAt({ lat: at[0], lon: at[1] }, "Dropped pin", "Somewhere");
  }
  return null;
}
