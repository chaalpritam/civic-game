import { FOOTPATH_WIDTH, buildingLookup, isDriven, nearestRoad, seededRandom, walker } from "./areaquery";
import type { TileId } from "./geo";
import type { MapAreaData, MapBuilding, MapRoad, PoiKind } from "./mapdata";
import type { MissionDef } from "./missions";

/**
 * Missions for a real place, generated from its map data: clean up the
 * nearest named street, clear the footpaths of another, and walk elderly
 * residents across real zebra crossings. Deterministic per area and start
 * point, so a place offers the same missions on every visit and device.
 */

/** The kinds of mission a real place offers; "plant" is the shared drive in its park (see areaplanting). */
export type AreaMissionKind = "clean" | "clear" | "cross" | "plant";

/** Mission ids name their area: "<tile x>-<tile y>-<kind>". */
export const AREA_MISSION_ID = /^\d{1,7}-\d{1,7}-(clean|clear|cross|plant)$/;
export const areaMissionId = (tile: TileId, kind: AreaMissionKind) => `${tile.x}-${tile.y}-${kind}`;

export const LITTER_TYPE_IDS = ["bottle", "packet", "cup", "can", "peel", "coconut", "leaf", "food"] as const;
export type LitterTypeId = (typeof LITTER_TYPE_IDS)[number];
export const OBSTRUCTION_KINDS = ["crates", "rubble", "scooter", "cart"] as const;
export type ObstructionKindId = (typeof OBSTRUCTION_KINDS)[number];

export interface Spot {
  x: number;
  z: number;
  /** Rotation about y; +z in the object's frame faces this way. */
  rot: number;
}

export interface AreaLitter extends Spot {
  id: string;
  type: LitterTypeId;
}

/** Twin wet/dry bins with a sign, side by side along the footpath, facing the road. */
export interface AreaStation {
  id: string;
  wet: { x: number; z: number };
  dry: { x: number; z: number };
  sign: { x: number; z: number };
  rot: number;
}

export interface AreaObstruction extends Spot {
  id: string;
  kind: ObstructionKindId;
}

export interface AreaElder {
  id: string;
  name: string;
  style: "saree" | "veshti";
  start: { x: number; z: number };
  dest: { x: number; z: number };
  /** Where they are going, e.g. "the bus stop" or "Saravana Stores". */
  where: string;
}

/** A zebra crossing the crossings mission uses (drawn even if not mapped). */
export interface AreaCrossing extends Spot {
  width: number;
}

export interface AreaMissions {
  cleanup: { def: MissionDef; street: string; litter: AreaLitter[]; stations: AreaStation[]; host: Spot } | null;
  footpaths: { def: MissionDef; street: string; obstructions: AreaObstruction[]; host: Spot } | null;
  crossings: { def: MissionDef; elders: AreaElder[]; crossings: AreaCrossing[] } | null;
}

const LITTER_COUNT = 12;
const OBSTRUCTION_COUNT = 8;
const ELDER_COUNT = 3;
const EDGE = 5;
/** How far along the street from Selvi's stall the obstructions lie: within sight of her. */
const FOOTPATH_STRETCH = 150;

const ELDER_NAMES: { name: string; style: AreaElder["style"] }[] = [
  { name: "Lakshmi Paati", style: "saree" },
  { name: "Ramaswamy Thatha", style: "veshti" },
  { name: "Kamala Paati", style: "saree" },
  { name: "Govindan Thatha", style: "veshti" },
  { name: "Saroja Paati", style: "saree" },
  { name: "Murugan Thatha", style: "veshti" },
];
const ERRANDS = ["the bus stop", "the pharmacy", "her daughter's house", "the vegetable shop", "the temple", "the bank", "his friend's house"];
const DESTINATION_KINDS: readonly PoiKind[] = ["shop", "food", "marketplace", "place_of_worship", "school", "hospital", "bus_stop"];

/** A road and the frame of a point along it. */
interface Along {
  road: MapRoad;
  x: number;
  z: number;
  ux: number;
  uz: number;
}

function footing(road: MapRoad, s: number): Along {
  const [x, z, ux, uz] = walker(road.points).at(s);
  return { road, x, z, ux, uz };
}

/** A point beside the road: `side` +1 is the left of travel, -1 the right; `off` metres from the centre line. */
const beside = (a: Along, side: number, off: number) => ({ x: a.x - a.uz * off * side, z: a.z + a.ux * off * side });
/** Facing the road from a point on `side` of it. */
const facingRoad = (a: Along, side: number) => Math.atan2(a.uz * side, -a.ux * side);
const roadName = (r: MapRoad) => r.name ?? (r.kind === "major" ? "the main road" : "the street");

export function generateAreaMissions(area: MapAreaData, buildings: readonly MapBuilding[], start: [number, number]): AreaMissions {
  const rand = seededRandom(area.tile.x * 92821 + area.tile.y * 68917 + Math.round(start[0]) * 7 + Math.round(start[1]) * 13);
  const [w, h] = area.size;
  const inBuilding = buildingLookup(buildings);
  const driven = area.roads.filter(isDriven);
  const inside = (x: number, z: number) => x > EDGE && z > EDGE && x < w - EDGE && z < h - EDGE;
  /** Free to stand on: in the area, outside buildings, and off the asphalt of any road. */
  const free = (x: number, z: number) => {
    if (!inside(x, z) || inBuilding(x, z)) return false;
    const near = nearestRoad(driven, x, z);
    return !near || near.d > near.road.width / 2 + 0.2;
  };
  const distToStart = (r: MapRoad) => nearestRoad([r], start[0], start[1])?.d ?? Infinity;

  // Streets to work on: real named ones with traffic, long enough, nearest the start first.
  const streets = driven
    .filter((r) => r.kind !== "service" && walker(r.points).length >= 60)
    .sort((a, b) => Number(!a.name) - Number(!b.name) || distToStart(a) - distToStart(b));

  // The nearest street that has room for each mission; the two missions take different streets.
  let cleanupMission: AreaMissions["cleanup"] = null;
  for (const road of streets) if ((cleanupMission = cleanup(road))) break;
  let footpathMission: AreaMissions["footpaths"] = null;
  for (const road of streets) {
    if (cleanupMission && roadName(road) === cleanupMission.street) continue;
    if ((footpathMission = footpaths(road))) break;
  }

  return { cleanup: cleanupMission, footpaths: footpathMission, crossings: crossings() };

  function cleanup(road: MapRoad): AreaMissions["cleanup"] {
    const len = walker(road.points).length;
    const street = roadName(road);
    const stations: AreaStation[] = [];
    let host: Spot | null = null;
    for (const [i, frac] of [0.25, 0.72].entries()) {
      // Search outward from the ideal spot for room on the footpath's outer edge.
      for (let tries = 0; tries < 12; tries++) {
        const s = Math.min(len - 4, Math.max(4, frac * len + (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * 3));
        const a = footing(road, s);
        const side = i === 0 ? 1 : -1;
        const off = road.width / 2 + FOOTPATH_WIDTH - 0.5;
        const c = beside(a, side, off);
        const along = (d: number) => ({ x: c.x + a.ux * d, z: c.z + a.uz * d });
        const wet = along(-0.9);
        const dry = along(0.9);
        const sign = along(3.2);
        const hostAt = along(-2.6);
        if (![wet, dry, sign, ...(i === 0 ? [hostAt] : [])].every((p) => free(p.x, p.z))) continue;
        stations.push({ id: `s${i + 1}`, wet, dry, sign, rot: facingRoad(a, side) });
        if (i === 0) host = { ...hostAt, rot: facingRoad(a, side) };
        break;
      }
    }
    if (stations.length < 2 || !host) return null;

    const litter: AreaLitter[] = [];
    for (let tries = 0; litter.length < LITTER_COUNT && tries < 200; tries++) {
      const s = len * (0.08 + 0.84 * rand());
      const a = footing(road, s);
      const side = rand() < 0.5 ? 1 : -1;
      // Mostly on the footpath, some in the gutter at the road's edge.
      const off = rand() < 0.25 ? road.width / 2 - 0.3 : road.width / 2 + 0.4 + rand() * (FOOTPATH_WIDTH - 0.8);
      const p = beside(a, side, off);
      const onRoadEdge = off < road.width / 2;
      if (!inside(p.x, p.z) || inBuilding(p.x, p.z) || (!onRoadEdge && !free(p.x, p.z))) continue;
      if (litter.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 3)) continue;
      // Clear of the bins, sign and Meena, so their prompts never compete with a piece of litter.
      const fixtures = [host!, ...stations.flatMap((st) => [st.wet, st.dry, st.sign])];
      if (fixtures.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 3.5)) continue;
      const type = LITTER_TYPE_IDS[litter.length % LITTER_TYPE_IDS.length];
      litter.push({ id: `l${litter.length + 1}`, type, x: round(p.x), z: round(p.z), rot: round(rand() * Math.PI * 2) });
    }
    if (litter.length < LITTER_COUNT / 2) return null;

    return {
      def: {
        id: areaMissionId(area.tile, "clean"),
        title: `Clean up ${street}`,
        summary: `Pick up the litter on ${street} and sort it into wet and dry bins.`,
        rewardXp: 100,
        perfectBonusXp: 50,
      },
      street,
      litter,
      stations,
      host,
    };
  }

  function footpaths(road: MapRoad): AreaMissions["footpaths"] {
    const len = walker(road.points).length;
    const street = roadName(road);
    const off = road.width / 2 + FOOTPATH_WIDTH / 2;
    let host: Spot | null = null;
    let hostAt = 0;
    for (let s = 4; s < len * 0.4 && !host; s += 3) {
      const a = footing(road, s);
      const p = beside(a, 1, road.width / 2 + FOOTPATH_WIDTH - 0.4);
      if (free(p.x, p.z)) {
        host = { ...p, rot: facingRoad(a, 1) };
        hostAt = s;
      }
    }
    if (!host) return null;
    const from = Math.max(2, hostAt - 20);
    const to = Math.min(len - 2, hostAt + FOOTPATH_STRETCH);

    const obstructions: AreaObstruction[] = [];
    for (let tries = 0; obstructions.length < OBSTRUCTION_COUNT && tries < 200; tries++) {
      const a = footing(road, from + (to - from) * rand());
      const side = rand() < 0.5 ? 1 : -1;
      const p = beside(a, side, off);
      if (!free(p.x, p.z) || Math.hypot(p.x - host.x, p.z - host.z) < 4) continue;
      if (obstructions.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 6)) continue;
      const kind = OBSTRUCTION_KINDS[obstructions.length % OBSTRUCTION_KINDS.length];
      // Parked along the footpath, sometimes facing the other way.
      const rot = Math.atan2(a.ux, a.uz) + (rand() < 0.5 ? 0 : Math.PI);
      obstructions.push({ id: `o${obstructions.length + 1}`, kind, x: round(p.x), z: round(p.z), rot: round(rot) });
    }
    if (obstructions.length < OBSTRUCTION_COUNT / 2) return null;

    return {
      def: {
        id: areaMissionId(area.tile, "clear"),
        title: `Clear the footpaths on ${street}`,
        summary: `Move the crates, rubble and parked scooters blocking the footpaths on ${street}, so people don't have to walk in the road.`,
        rewardXp: 100,
        perfectBonusXp: 0,
      },
      street,
      obstructions,
      host,
    };
  }

  function crossings(): AreaMissions["crossings"] {
    // Mapped zebra crossings on roads with traffic, then quiet mid-block spots if there are too few.
    const candidates: Along[] = [];
    for (const p of area.pois) {
      if (p.kind !== "crossing") continue;
      const near = nearestRoad(driven, p.at[0], p.at[1]);
      if (!near || near.d > 3 || near.road.kind === "service") continue;
      const along = alongAt(near.road, near.x, near.z);
      if (along) candidates.push(along);
    }
    for (const road of streets) {
      const len = walker(road.points).length;
      for (let s = 15; s < len - 15; s += 40) candidates.push(footing(road, s));
    }
    const near = (a: Along) => Math.hypot(a.x - start[0], a.z - start[1]);
    const mapped = candidates.length - streets.reduce((n, r) => n + Math.max(0, Math.floor((walker(r.points).length - 30) / 40) + 1), 0);
    const ordered = [...candidates.slice(0, Math.max(0, mapped)).sort((a, b) => near(a) - near(b)), ...candidates.slice(Math.max(0, mapped)).sort((a, b) => near(a) - near(b))];

    const elders: AreaElder[] = [];
    const used: AreaCrossing[] = [];
    const names = [...ELDER_NAMES].sort(() => rand() - 0.5);
    for (const a of ordered) {
      if (elders.length >= ELDER_COUNT) break;
      if (used.some((c) => Math.hypot(c.x - a.x, c.z - a.z) < 25)) continue;
      const side = rand() < 0.5 ? 1 : -1;
      const off = a.road.width / 2 + 1;
      const from = beside(a, side, off);
      const to = beside(a, -side, off);
      if (!free(from.x, from.z) || !free(to.x, to.z)) continue;
      const who = names[elders.length];
      elders.push({
        id: `e${elders.length + 1}`,
        name: who.name,
        style: who.style,
        start: { x: round(from.x), z: round(from.z) },
        dest: { x: round(to.x), z: round(to.z) },
        where: destinationNear(to.x, to.z) ?? ERRANDS[Math.floor(rand() * ERRANDS.length)].replace(who.style === "veshti" ? "her" : "his", who.style === "veshti" ? "his" : "her"),
      });
      used.push({ x: round(a.x), z: round(a.z), rot: round(Math.atan2(-a.uz, a.ux)), width: a.road.width });
    }
    if (elders.length === 0) return null;

    const nearest = nearestRoad(driven, start[0], start[1])?.road;
    return {
      def: {
        id: areaMissionId(area.tile, "cross"),
        title: "Help people cross safely",
        summary: `Walk elderly residents across the zebra crossings${nearest?.name ? ` around ${nearest.name}` : ""}. Go slowly: they follow you.`,
        rewardXp: 120,
        perfectBonusXp: 0,
      },
      elders,
      crossings: used,
    };
  }

  function alongAt(road: MapRoad, x: number, z: number): Along | null {
    const wk = walker(road.points);
    let best = 0;
    let bestD = Infinity;
    for (let s = 0; s <= wk.length; s += 1) {
      const [px, pz] = wk.at(s);
      const d = Math.hypot(px - x, pz - z);
      if (d < bestD) [best, bestD] = [s, d];
    }
    return bestD < 3 ? footing(road, best) : null;
  }

  function destinationNear(x: number, z: number) {
    let best: { name: string; d: number } | null = null;
    for (const p of area.pois) {
      if (!p.name || !DESTINATION_KINDS.includes(p.kind)) continue;
      const d = Math.hypot(p.at[0] - x, p.at[1] - z);
      if (d < 60 && (!best || d < best.d)) best = { name: p.name, d };
    }
    return best?.name;
  }
}

const round = (v: number) => Math.round(v * 100) / 100;
