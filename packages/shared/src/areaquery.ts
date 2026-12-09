import type { MapBuilding, MapRoad, Point } from "./mapdata";

/** Shared questions about a map area: footpaths, nearest roads, buildings, walking along a road. */

/** Paved footpath on each side of a driven road. */
export const FOOTPATH_WIDTH = 2.4;

/** Roads with traffic (and footpaths beside them), as opposed to paths, steps and cycle tracks. */
export const isDriven = (r: MapRoad) => r.kind === "major" || r.kind === "street" || r.kind === "service";

export function pointInRing(x: number, z: number, ring: Point[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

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
export function nearestRoad(roads: readonly MapRoad[], x: number, z: number) {
  let best: { road: MapRoad; x: number; z: number; d: number } | null = null;
  for (const road of roads) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [px, pz, d] = nearestOnSegment(x, z, road.points[i], road.points[i + 1]);
      if (!best || d < best.d) best = { road, x: px, z: pz, d };
    }
  }
  return best;
}

/** A quick "is this point inside any building?" test, bucketed so it stays cheap. */
export function buildingLookup(buildings: readonly MapBuilding[]) {
  const CELL = 40;
  const grid = new Map<string, MapBuilding[]>();
  for (const b of buildings) {
    let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of b.footprint) [minX, minZ, maxX, maxZ] = [Math.min(minX, x), Math.min(minZ, z), Math.max(maxX, x), Math.max(maxZ, z)];
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const k = `${cx},${cz}`;
        const list = grid.get(k);
        if (list) list.push(b);
        else grid.set(k, [b]);
      }
    }
  }
  return (x: number, z: number) => (grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some((b) => pointInRing(x, z, b.footprint));
}

/** Points and directions by distance along a polyline. */
export function walker(points: readonly Point[]) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return {
    length: cum[cum.length - 1],
    /** [x, z, ux, uz] at distance d: the point and the unit direction of travel. */
    at(d: number): [number, number, number, number] {
      let i = 1;
      while (i < cum.length - 1 && cum[i] < d) i++;
      const [x0, z0] = points[i - 1];
      const [x1, z1] = points[i];
      const len = cum[i] - cum[i - 1] || 1;
      const t = Math.max(0, Math.min(1, (d - cum[i - 1]) / len));
      return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, (x1 - x0) / len, (z1 - z0) / len];
    },
  };
}

/** Seeded random numbers (mulberry32), so generated content is the same on every visit. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
