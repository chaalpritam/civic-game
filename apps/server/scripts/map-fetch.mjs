#!/usr/bin/env node
/**
 * Warm the map cache through a running API, so players don't wait for
 * Overpass on their first visit.
 *
 *   pnpm --filter @civic/server map:fetch -- chennai            the start area of a city
 *   pnpm --filter @civic/server map:fetch -- chennai --radius 1 and the ring of areas around it
 *   pnpm --filter @civic/server map:fetch -- 13.04,80.23        any point
 *   pnpm --filter @civic/server map:fetch -- --all              every city in the picker
 */
import { PLAY_CITIES, playCityById, tileFor, tileKey } from "@civic/shared";

const api = process.env.API_URL ?? "http://localhost:4000";
const args = process.argv.slice(2).filter((a) => a !== "--");
const radiusAt = args.indexOf("--radius");
const radius = radiusAt >= 0 ? Number(args[radiusAt + 1]) : 0;
const targets = args.filter((a, i) => !a.startsWith("--") && (radiusAt < 0 || i !== radiusAt + 1));

const centres = args.includes("--all")
  ? PLAY_CITIES
  : targets.map((t) => {
      const city = playCityById(t);
      if (city) return city;
      const [lat, lon] = t.split(",").map(Number);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error(`Not a city id or lat,lon: ${t}`);
      return { name: t, lat, lon };
    });
if (centres.length === 0) {
  console.error("Usage: map:fetch -- <city-id | lat,lon>... [--radius N] | --all");
  process.exit(1);
}

for (const c of centres) {
  const centre = tileFor(c);
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const t = { z: centre.z, x: centre.x + dx, y: centre.y + dy };
      const started = Date.now();
      const res = await fetch(`${api}/v1/map/areas/${tileKey(t)}`);
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      if (!res.ok) {
        console.log(`${c.name} ${tileKey(t)}: HTTP ${res.status} (${seconds}s)`);
        continue;
      }
      const d = await res.json();
      console.log(`${c.name} ${tileKey(t)}: ${d.roads.length} roads, ${d.buildings.length} buildings, ${d.areas.length} areas, ${d.pois.length} points (${seconds}s)`);
    }
  }
}
