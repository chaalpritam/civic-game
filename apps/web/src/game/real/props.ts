import { pointInRing, type MapAreaData, type MapBuilding, type MapRoad, type Point } from "@civic/shared";
import { nearestRoad } from "./world";
import { FOOTPATH } from "./RealStreets";

/** Where a real place's trees and street furniture go, worked out once per area. */

export interface Placed {
  x: number;
  z: number;
  /** Rotation about y. */
  rot: number;
  /** 0–1, for size and tint variety. */
  t: number;
}

const driven = (r: MapRoad) => r.kind === "major" || r.kind === "street" || r.kind === "service";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bboxOf(ring: Point[]) {
  let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of ring) [minX, minZ, maxX, maxZ] = [Math.min(minX, x), Math.min(minZ, z), Math.max(maxX, x), Math.max(maxZ, z)];
  return { minX, minZ, maxX, maxZ };
}

/** A quick "is this inside any building?" test, bucketed so it stays cheap. */
function buildingIndex(buildings: MapBuilding[]) {
  const CELL = 40;
  const grid = new Map<string, MapBuilding[]>();
  for (const b of buildings) {
    const bb = bboxOf(b.footprint);
    for (let cx = Math.floor(bb.minX / CELL); cx <= Math.floor(bb.maxX / CELL); cx++) {
      for (let cz = Math.floor(bb.minZ / CELL); cz <= Math.floor(bb.maxZ / CELL); cz++) {
        const k = `${cx},${cz}`;
        grid.set(k, [...(grid.get(k) ?? []), b]);
      }
    }
  }
  return (x: number, z: number) => (grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some((b) => pointInRing(x, z, b.footprint));
}

export function placeProps(area: MapAreaData, buildings: MapBuilding[]) {
  const rand = rng(area.tile.x * 2654435761 + area.tile.y);
  const inBuilding = buildingIndex(buildings);
  const roads = area.roads.filter(driven);
  const allRoads = area.roads;
  const [w, h] = area.size;
  const inside = (x: number, z: number) => x > 1 && z > 1 && x < w - 1 && z < h - 1;
  const clearOfRoads = (x: number, z: number, margin: number) => {
    const r = nearestRoad(allRoads, x, z);
    return !r || r.d > r.road.width / 2 + (driven(r.road) ? FOOTPATH : 0) + margin;
  };

  // Trees scattered through parks and woods, clear of paths and buildings.
  const trees: Placed[] = [];
  for (const a of area.areas) {
    const spacing = a.kind === "wood" ? 6 : a.kind === "park" || a.kind === "cemetery" ? 10 : 0;
    const ring = a.rings[0];
    if (!spacing || !ring) continue;
    const bb = bboxOf(ring);
    for (let x = bb.minX + spacing / 2; x < bb.maxX; x += spacing) {
      for (let z = bb.minZ + spacing / 2; z < bb.maxZ; z += spacing) {
        const tx = x + (rand() - 0.5) * spacing * 0.8;
        const tz = z + (rand() - 0.5) * spacing * 0.8;
        if (!inside(tx, tz) || !pointInRing(tx, tz, ring) || a.rings.slice(1).some((hole) => pointInRing(tx, tz, hole))) continue;
        if (!clearOfRoads(tx, tz, 1.5) || inBuilding(tx, tz)) continue;
        trees.push({ x: tx, z: tz, rot: rand() * Math.PI * 2, t: rand() });
      }
    }
  }

  // Street trees along the outer edge of footpaths, as on Chennai's avenues.
  for (const r of roads) {
    if (r.kind === "service") continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const [x0, z0] = r.points[i];
      const [x1, z1] = r.points[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ux = (x1 - x0) / len;
      const uz = (z1 - z0) / len;
      for (let s = 7; s < len - 7; s += 11 + rand() * 6) {
        if (rand() < 0.45) continue;
        const side = rand() < 0.5 ? 1 : -1;
        const off = r.width / 2 + FOOTPATH - 0.5;
        const tx = x0 + ux * s - uz * off * side;
        const tz = z0 + uz * s + ux * off * side;
        // Skip spots on another road (junctions) or inside a building.
        const near = nearestRoad(allRoads, tx, tz);
        if (!inside(tx, tz) || (near && near.road !== r && near.d < near.road.width / 2 + 1) || inBuilding(tx, tz)) continue;
        trees.push({ x: tx, z: tz, rot: rand() * Math.PI * 2, t: rand() });
      }
    }
  }

  // Street furniture from mapped points, turned to face the nearest road.
  const facing = (x: number, z: number) => {
    const r = nearestRoad(roads, x, z);
    return r ? { road: r, rot: Math.atan2(r.x - x, r.z - z) } : null;
  };
  const benches: Placed[] = [];
  const bins: Placed[] = [];
  const shelters: Placed[] = [];
  const signals: Placed[] = [];
  const crossings: { x: number; z: number; rot: number; width: number }[] = [];

  for (const p of area.pois) {
    const [x, z] = p.at;
    if (!inside(x, z)) continue;
    const f = facing(x, z);
    const t = rand();
    if (p.kind === "bench") benches.push({ x, z, rot: f && f.road.d < 12 ? f.rot : t * Math.PI * 2, t });
    else if (p.kind === "waste_basket") bins.push({ x, z, rot: f?.rot ?? 0, t });
    else if (f && (p.kind === "bus_stop" || p.kind === "traffic_signals")) {
      // Mapped at the road's centre or edge: set them on the footpath instead.
      const { road } = f;
      const dx = x - road.x;
      const dz = z - road.z;
      const d = Math.hypot(dx, dz);
      const [nx, nz] = d > 0.3 ? [dx / d, dz / d] : roadNormal(road.road, road.x, road.z);
      const off = road.road.width / 2 + (p.kind === "bus_stop" ? 1.4 : 0.5);
      const px = road.x + nx * off;
      const pz = road.z + nz * off;
      if (road.d > 20 || inBuilding(px, pz)) continue;
      (p.kind === "bus_stop" ? shelters : signals).push({ x: px, z: pz, rot: Math.atan2(-nx, -nz), t });
    } else if (p.kind === "crossing" && f && f.road.d < 3) {
      const [nx, nz] = roadNormal(f.road.road, f.road.x, f.road.z);
      crossings.push({ x: f.road.x, z: f.road.z, rot: Math.atan2(nx, nz), width: f.road.road.width });
    }
  }
  return { trees, benches, bins, shelters, signals, crossings };
}

/** A unit vector across `road` at its point nearest (x, z). */
function roadNormal(road: MapRoad, x: number, z: number): [number, number] {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < road.points.length - 1; i++) {
    const [ax, az] = road.points[i];
    const [bx, bz] = road.points[i + 1];
    const d = Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z);
    if (d < bestD) [best, bestD] = [i, d];
  }
  const [ax, az] = road.points[best];
  const [bx, bz] = road.points[best + 1];
  const len = Math.hypot(bx - ax, bz - az) || 1;
  return [-(bz - az) / len, (bx - ax) / len];
}
