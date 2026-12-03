/** Server configuration from the environment (apps/server/.env is loaded in development). */

export interface Config {
  port: number;
  databaseUrl: string;
  /** Allowed browser origin when the web app calls the API directly (not via the Next.js proxy). */
  webOrigin: string;
}

export function loadConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 4000),
    databaseUrl: process.env.DATABASE_URL ?? "postgres://civic:civic@localhost:54329/civic",
    webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  };
}

export const CONFIG = Symbol("CONFIG");
