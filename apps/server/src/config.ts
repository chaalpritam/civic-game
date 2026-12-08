/** Server configuration from the environment (apps/server/.env is loaded in development). */

export interface Config {
  port: number;
  databaseUrl: string;
  /** Allowed browser origin when the web app calls the API directly (not via the Next.js proxy). */
  webOrigin: string;
  /** Overpass API endpoints for OpenStreetMap data, tried in order (public mirrors by default; use a self-hosted one to scale). */
  overpassUrls: string[];
  /** Days before a cached map area is fetched again. */
  mapCacheDays: number;
  /** Nominatim geocoder for place search (public by default; self-host to scale). */
  nominatimUrl: string;
}

export function loadConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 4000),
    databaseUrl: process.env.DATABASE_URL ?? "postgres://civic:civic@localhost:54329/civic",
    webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    overpassUrls: (process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter")
      .split(",")
      .map((u) => u.trim())
      .filter(Boolean),
    mapCacheDays: Number(process.env.MAP_CACHE_DAYS ?? 30),
    nominatimUrl: process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org/search",
  };
}

export const CONFIG = Symbol("CONFIG");
