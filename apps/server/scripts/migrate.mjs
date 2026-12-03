// Apply SQL migrations in apps/server/migrations, in file-name order, once each.
// Each file runs in its own transaction and is recorded in schema_migrations.
// Usage: pnpm db:migrate   (reads DATABASE_URL, or apps/server/.env)
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
try {
  process.loadEnvFile(join(root, ".env"));
} catch {
  // No .env: use the real environment.
}

const url = process.env.DATABASE_URL ?? "postgres://civic:civic@localhost:54329/civic";
const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  const done = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir(join(root, "migrations"))).filter((f) => f.endsWith(".sql")).sort();

  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(join(root, "migrations", file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`✗ ${file}: ${err.message}`);
      process.exitCode = 1;
      break;
    }
    console.log(`✓ ${file}`);
    applied++;
  }
  if (!process.exitCode) console.log(applied ? `Applied ${applied} migration(s).` : "Database is up to date.");
} finally {
  await client.end();
}
