import { DEFAULT_CITY, playCityById, tileFor, tileKey, type LatLon, type TileId } from "@civic/shared";

/** How a place was chosen: from the city list, a search, the device's location, or a shared link. */
export type PlaceSource = "city" | "search" | "device" | "link";

/** A real place to play: where the player starts and the map area around it. */
export interface RealPlace extends LatLon {
  /** What to call where the player starts, e.g. "T. Nagar". */
  name: string;
  /** The city or broader area, e.g. "Chennai". */
  city: string;
  tile: TileId;
  source: PlaceSource;
}

export function placeAt(p: LatLon, name: string, city: string, source: PlaceSource): RealPlace {
  return { lat: p.lat, lon: p.lon, name, city, tile: tileFor(p), source };
}

/** Identifies a place for remounting the world when it changes. */
export const placeKey = (p: RealPlace) => `${tileKey(p.tile)}@${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;

const validLatLon = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180;

/**
 * A place asked for in a shared link: `?place=<city id>` (e.g. ?place=chennai)
 * or `?at=<lat>,<lon>`.
 */
export function placeFromUrl(search = typeof window === "undefined" ? "" : window.location.search): RealPlace | null {
  const params = new URLSearchParams(search);
  const id = params.get("place");
  if (id) {
    const city = playCityById(id) ?? (id === "default" ? DEFAULT_CITY : undefined);
    if (city) return placeAt(city, city.start, city.name, "city");
  }
  const at = params.get("at")?.split(",").map(Number);
  if (at && at.length === 2 && validLatLon(at[0], at[1])) return placeAt({ lat: at[0], lon: at[1] }, "Dropped pin", "Shared link", "link");
  return null;
}

const SAVED = "civic-place-v1";

/**
 * The last city or searched place, kept on this device so the game reopens
 * there. A device location is never saved: it is asked for afresh each time.
 */
export function savedPlace(): RealPlace | null {
  if (typeof window === "undefined") return null;
  try {
    const p = JSON.parse(localStorage.getItem(SAVED) ?? "null") as Partial<RealPlace> | null;
    if (!p || typeof p.name !== "string" || typeof p.city !== "string" || !validLatLon(Number(p.lat), Number(p.lon))) return null;
    return placeAt({ lat: Number(p.lat), lon: Number(p.lon) }, p.name, p.city, p.source === "search" ? "search" : "city");
  } catch {
    return null;
  }
}

export function savePlace(place: RealPlace) {
  if (typeof window === "undefined") return;
  if (place.source === "city" || place.source === "search") {
    localStorage.setItem(SAVED, JSON.stringify({ lat: place.lat, lon: place.lon, name: place.name, city: place.city, source: place.source }));
  }
}

/**
 * True once a place has been chosen on this device. Someone who last chose
 * the retired story city (saved as null) is asked again.
 */
export function hasChosenPlace(): boolean {
  return savedPlace() !== null;
}

/** Where to play before anyone has chosen: the first of the cities. */
export const defaultPlace = (): RealPlace => placeAt(DEFAULT_CITY, DEFAULT_CITY.start, DEFAULT_CITY.name, "city");

/** Where the game opens: a shared link first, then the last place chosen here, then the default. */
export function initialPlace(): RealPlace {
  return placeFromUrl() ?? savedPlace() ?? defaultPlace();
}
