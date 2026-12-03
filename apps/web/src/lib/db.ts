import pg from "pg";

/**
 * PostgreSQL pool for the web app (used by Auth.js). Cached on globalThis so
 * hot reloads in development do not open a new pool each time.
 */
const globalForDb = globalThis as unknown as { civicPool?: pg.Pool };

export const pool =
  globalForDb.civicPool ??
  new pg.Pool({
    connectionString: process.env.DATABASE_URL ?? "postgres://civic:civic@localhost:54329/civic",
    max: 5,
  });

if (process.env.NODE_ENV !== "production") globalForDb.civicPool = pool;
