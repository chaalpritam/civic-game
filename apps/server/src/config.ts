/** Server configuration from the environment (apps/server/.env is loaded in development). */

export interface Config {
  port: number;
  databaseUrl: string;
  /** Allowed browser origin when the web app calls the API directly (not via the Next.js proxy). */
  webOrigin: string;
  /** Overpass API endpoint for OpenStreetMap data (public by default; point at a self-hosted one to scale). */
  overpassUrl: string;
  /** Days before a cached map area is fetched again. */
  mapCacheDays: number;
}

export function loadConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 4000),
    databaseUrl: process.env.DATABASE_URL ?? "postgres://civic:civic@localhost:54329/civic",
    webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    overpassUrl: process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter",
    mapCacheDays: Number(process.env.MAP_CACHE_DAYS ?? 30),
  };
}

export const CONFIG = Symbol("CONFIG");
