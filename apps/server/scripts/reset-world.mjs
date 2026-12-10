// Development helper: undo every area's shared world (planted trees, community
// challenge progress and contributions) so it can be played again.
// Usage: pnpm --filter @civic/server world:reset   (then restart the API)
// Refuses to run with NODE_ENV=production. Player progress is not touched.
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to reset the shared world in production.");
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
try {
  process.loadEnvFile(join(root, ".env"));
} catch {
  // No .env: use the real environment.
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://civic:civic@localhost:54329/civic" });
await client.connect();
try {
  await client.query("BEGIN");
  const trees = await client.query("DELETE FROM world_trees");
  const contributions = await client.query("DELETE FROM challenge_contributions");
  await client.query("UPDATE community_challenges SET progress = 0, completed_at = NULL");
  await client.query("COMMIT");
  console.log(`Shared world reset: ${trees.rowCount} tree(s) and ${contributions.rowCount} contribution(s) removed. Restart the API to reload it.`);
} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  await client.end();
}
