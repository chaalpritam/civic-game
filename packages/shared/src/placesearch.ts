/** Place search: what the API returns for a typed place name. */

export interface PlaceResult {
  /** Stable id for the result (the OpenStreetMap object it came from). */
  id: string;
  /** What to call it, e.g. "Mylapore". */
  name: string;
  /** Where it is, e.g. "Chennai, Tamil Nadu, India". */
  detail: string;
  lat: number;
  lon: number;
}

export interface PlaceSearchResponse {
  results: PlaceResult[];
  attribution: string;
}

/** Longest query accepted, and the most results returned. */
export const PLACE_QUERY_MAX = 120;
export const PLACE_RESULTS_MAX = 6;

/** Tidy a typed query: trimmed, single-spaced, capped, case-folded for caching. */
export function normalisePlaceQuery(q: unknown): string | null {
  if (typeof q !== "string") return null;
  const tidy = q.replace(/\s+/g, " ").trim().slice(0, PLACE_QUERY_MAX);
  return tidy.length >= 2 ? tidy.toLowerCase() : null;
}

interface NominatimItem {
  osm_type?: string;
  osm_id?: number;
  lat?: string;
  lon?: string;
  name?: string;
  display_name?: string;
}

/**
 * Turn a Nominatim search response (format=jsonv2) into place results:
 * named, with valid coordinates, without duplicates of the same name and
 * detail. The name is the place's own name, the detail the rest of its
 * address after it.
 */
export function parseNominatim(json: unknown): PlaceResult[] {
  if (!Array.isArray(json)) return [];
  const out: PlaceResult[] = [];
  const seen = new Set<string>();
  for (const item of json as NominatimItem[]) {
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) continue;
    const parts = (item.display_name ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const name = item.name?.trim() || parts[0];
    if (!name) continue;
    // Postcodes add nothing to "where is this?".
    const rest = (parts[0] === name ? parts.slice(1) : parts).filter((p) => !/^[\d\s-]+$/.test(p));
    // Long addresses: keep the broad end (city, region, country).
    const detail = rest.slice(-3).join(", ");
    const key = `${name}|${detail}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: `${item.osm_type ?? "x"}/${item.osm_id ?? out.length}`, name, detail, lat, lon });
    if (out.length >= PLACE_RESULTS_MAX) break;
  }
  return out;
}
