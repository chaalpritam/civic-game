import { FOOTPATH_WIDTH, buildingLookup, isDriven, nearestRoad, pointInRing, seededRandom } from "./areaquery";
import type { TileId } from "./geo";
import type { MapArea, MapAreaData, MapBuilding, Point } from "./mapdata";
import type { MissionDef } from "./missions";
import type { Spot } from "./areamissions";

/**
 * The shared planting drive for a real place: empty beds in its biggest park,
 * planted by everyone in the area together. Depends only on the area (not on
 * where anyone starts), so the server can work out the same beds and check
 * that a planter is really standing at one.
 */

export interface AreaTreeSpot {
  id: string;
  x: number;
  z: number;
}

export interface AreaPlanting {
  def: MissionDef;
  /** The park's name, or "the park". */
  park: string;
  spots: AreaTreeSpot[];
  /** Where Kavya stands with her crate of saplings. */
  host: Spot;
}

export const PLANTING_MISSION_ID = /^\d{1,7}-\d{1,7}-plant$/;
export const plantingMissionId = (tile: TileId) => `${tile.x}-${tile.y}-plant`;
export const TREE_SPOT_ID = /^t\d{1,2}$/;

const MAX_BEDS = 8;
const MIN_BEDS = 3;
/** Beds this far apart, so each sapling has room to grow. */
const BED_SPACING = 6;
const EDGE = 5;
/** Parks smaller than this (m²) are too small for a drive. */
const MIN_PARK_AREA = 600;
/** Kinds of green space worth planting, best first. */
const PLANTABLE: readonly MapArea["kind"][] = ["park", "grass"];

function ringArea(ring: readonly Point[]) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return Math.abs(a) / 2;
}

function bboxOf(ring: readonly Point[]) {
  let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of ring) [minX, minZ, maxX, maxZ] = [Math.min(minX, x), Math.min(minZ, z), Math.max(maxX, x), Math.max(maxZ, z)];
  return { minX, minZ, maxX, maxZ };
}

/** The park to plant: the biggest park (else grass) mostly inside the area. */
function choosePark(area: MapAreaData): MapArea | null {
  const [w, h] = area.size;
  const inTile = (ring: Point[]) => ring.filter(([x, z]) => x > 0 && z > 0 && x < w && z < h).length / ring.length;
  for (const kind of PLANTABLE) {
    const parks = area.areas
      .filter((a) => a.kind === kind && a.rings[0] && inTile(a.rings[0]) >= 0.5 && ringArea(a.rings[0]) >= MIN_PARK_AREA)
      .sort((a, b) => ringArea(b.rings[0]) - ringArea(a.rings[0]) || a.id - b.id);
    if (parks.length) return parks[0];
  }
  return null;
}

/** Beds clear of paths, roads and buildings, spread through the park; null when there's no room for a drive. */
export function generateAreaPlanting(area: MapAreaData, buildings: readonly MapBuilding[]): AreaPlanting | null {
  const park = choosePark(area);
  if (!park) return null;
  const ring = park.rings[0];
  const holes = park.rings.slice(1);
  const [w, h] = area.size;
  const rand = seededRandom(area.tile.x * 15731 + area.tile.y * 789221 + park.id);
  const inBuilding = buildingLookup(buildings);
  const inPark = (x: number, z: number) => pointInRing(x, z, ring) && !holes.some((hole) => pointInRing(x, z, hole));
  const free = (x: number, z: number, margin: number) => {
    if (x < EDGE || z < EDGE || x > w - EDGE || z > h - EDGE || !inPark(x, z) || inBuilding(x, z)) return false;
    const r = nearestRoad(area.roads, x, z);
    return !r || r.d > r.road.width / 2 + (isDriven(r.road) ? FOOTPATH_WIDTH : 0) + margin;
  };

  // Candidate points on a jittered grid, a little in from the park's edge.
  const bb = bboxOf(ring);
  const candidates: [number, number][] = [];
  for (let x = bb.minX + BED_SPACING / 2; x < bb.maxX; x += BED_SPACING / 2) {
    for (let z = bb.minZ + BED_SPACING / 2; z < bb.maxZ; z += BED_SPACING / 2) {
      const px = x + (rand() - 0.5) * 1.5;
      const pz = z + (rand() - 0.5) * 1.5;
      if (free(px, pz, 1.6) && [0, 1, 2, 3].every((k) => inPark(px + Math.cos((k * Math.PI) / 2) * 2, pz + Math.sin((k * Math.PI) / 2) * 2))) {
        candidates.push([px, pz]);
      }
    }
  }
  if (candidates.length < MIN_BEDS) return null;

  // Grow a cluster outward from the candidate nearest the park's middle, so the beds sit together.
  const cx = candidates.reduce((s, c) => s + c[0], 0) / candidates.length;
  const cz = candidates.reduce((s, c) => s + c[1], 0) / candidates.length;
  candidates.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
  const round = (n: number) => Math.round(n * 100) / 100;
  const spots: AreaTreeSpot[] = [];
  for (const [x, z] of candidates) {
    if (spots.length >= MAX_BEDS) break;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < BED_SPACING)) continue;
    spots.push({ id: `t${spots.length + 1}`, x: round(x), z: round(z) });
  }
  if (spots.length < MIN_BEDS) return null;

  // Kavya stands beside the beds, facing them.
  const mx = spots.reduce((s, b) => s + b.x, 0) / spots.length;
  const mz = spots.reduce((s, b) => s + b.z, 0) / spots.length;
  let host: Spot | null = null;
  for (let r = 3; r <= 14 && !host; r += 1) {
    for (let k = 0; k < 12 && !host; k++) {
      const a = (k / 12) * Math.PI * 2;
      const x = mx + Math.cos(a) * r;
      const z = mz + Math.sin(a) * r;
      if (free(x, z, 0.8) && spots.every((s) => Math.hypot(s.x - x, s.z - z) > 2.6)) {
        host = { x: round(x), z: round(z), rot: Math.atan2(mx - x, mz - z) };
      }
    }
  }
  if (!host) return null;

  const name = park.name ?? "the park";
  return {
    def: {
      id: plantingMissionId(area.tile),
      title: `Green ${park.name ?? "the park"}`,
      summary: `Plant saplings in the empty beds in ${name}. Everyone here plants together, and it's faster with friends.`,
      rewardXp: 120,
      perfectBonusXp: 0,
    },
    park: name,
    spots,
    host,
  };
}
