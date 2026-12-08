import { pointInRing, projection, tileCorner, type MapAreaData, type MapRoad, type Point } from "@civic/shared";
import type { ActiveWorld } from "../world/active";
import type { RealPlace } from "./place";

/** Feet sit this far above the ground, as in the story city. */
const SPAWN_LIFT = 1.2;
/** A road name is used when the player is within this many metres of it. */
const NAME_RANGE = 22;

function nearestOnSegment(x: number, z: number, a: Point, b: Point): [number, number, number] {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2)) : 0;
  const px = a[0] + dx * t;
  const pz = a[1] + dz * t;
  return [px, pz, Math.hypot(x - px, z - pz)];
}

/** The closest point on any of `roads` to (x, z), and its distance. */
export function nearestRoad(roads: MapRoad[], x: number, z: number) {
  let best: { road: MapRoad; x: number; z: number; d: number } | null = null;
  for (const road of roads) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [px, pz, d] = nearestOnSegment(x, z, road.points[i], road.points[i + 1]);
      if (!best || d < best.d) best = { road, x: px, z: pz, d };
    }
  }
  return best;
}

/** Where a place's lat/lon falls in its area, in metres from the area's corner. */
export function placeInArea(place: RealPlace): [number, number] {
  return projection(tileCorner(place.tile)).toLocal(place);
}

/**
 * The ActiveWorld for a real place: spawn on the street nearest the chosen
 * point (so nobody starts inside a building), flat ground, and place names
 * from the nearest named road or the park or square the player is in.
 */
export function realWorld(place: RealPlace, area: MapAreaData): ActiveWorld {
  const [w, h] = area.size;
  const [px, pz] = placeInArea(place);
  const walkable = area.roads.filter((r) => r.kind !== "steps");
  const start = nearestRoad(walkable, px, pz);
  const spawn = start ? { x: start.x, y: SPAWN_LIFT, z: start.z } : { x: w / 2, y: SPAWN_LIFT, z: h / 2 };
  const named = area.roads.filter((r) => r.name);
  const namedAreas = area.areas.filter((a) => a.name && a.rings[0]);
  const district = { name: place.name, tagline: place.city };

  return {
    spawn,
    groundY: () => 0,
    locate(x, z) {
      const inside = namedAreas.find((a) => pointInRing(x, z, a.rings[0]));
      if (inside?.name) return inside.name;
      const road = nearestRoad(named, x, z);
      return road && road.d < NAME_RANGE && road.road.name ? road.road.name : place.name;
    },
    district: () => district,
    bounds: { minX: 0, maxX: w, minZ: 0, maxZ: h },
  };
}
