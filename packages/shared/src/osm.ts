import { projection, tileCorner, tileOffset, type LatLon, type TileId } from "./geo";
import {
  ATTRIBUTION,
  MAP_FORMAT_VERSION,
  type AreaKind,
  type MapArea,
  type MapAreaData,
  type MapBuilding,
  type MapPoi,
  type MapRoad,
  type MapWaterway,
  type Point,
  type PoiKind,
  type RoadKind,
} from "./mapdata";

/**
 * Convert an Overpass API response (`[out:json]` with `out geom`) for one
 * area into the game's map format. Pure and deterministic: the server runs
 * it once per area and caches the result.
 */

type Tags = Record<string, string>;
interface OsmNode {
  type: "node";
  id: number;
  lat: number;
  lon: number;
  tags?: Tags;
}
interface OsmWay {
  type: "way";
  id: number;
  geometry?: (LatLon | null)[];
  tags?: Tags;
}
interface OsmRelation {
  type: "relation";
  id: number;
  tags?: Tags;
  members?: { type: string; role: string; geometry?: (LatLon | null)[] }[];
}
type OsmElement = OsmNode | OsmWay | OsmRelation;

/** Geometry beyond the area by this much is cut off, so neighbouring areas overlap slightly at the seams. */
const MARGIN = 2;
/** Upper bound per area, so a pathological tile can't produce an enormous payload. */
const MAX_BUILDINGS = 15_000;

const round = (v: number) => Math.round(v * 10) / 10;

// ── Tags ────────────────────────────────────────────────────────────────────

/** Metres from a tag like "12", "12 m" or "12.5m"; undefined for anything else (feet, ranges, text). */
export function parseMetres(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(m|metres|meters)?\s*$/i.exec(v);
  if (!m) return undefined;
  const n = Number(m[1].replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

const parseCount = (v: string | undefined) => {
  const n = v === undefined ? NaN : Number.parseFloat(v);
  return Number.isFinite(n) && n >= 0 && n < 200 ? n : undefined;
};

/** A stable number in [0, 1) from an id, for deterministic variety. */
function jitter(id: number) {
  let h = id | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ── Roads ───────────────────────────────────────────────────────────────────

const ROAD_KIND: Record<string, RoadKind> = {
  motorway: "major", trunk: "major", primary: "major", secondary: "major", tertiary: "major",
  motorway_link: "major", trunk_link: "major", primary_link: "major", secondary_link: "major", tertiary_link: "major",
  residential: "street", unclassified: "street", living_street: "street", road: "street",
  service: "service",
  pedestrian: "path", footway: "path", path: "path", track: "path", bridleway: "path",
  steps: "steps",
  cycleway: "cycleway",
};

const ROAD_WIDTH: Record<string, number> = {
  motorway: 14, trunk: 12, primary: 11, secondary: 9.5, tertiary: 8,
  residential: 6.5, unclassified: 6, living_street: 5, road: 6, service: 4,
  pedestrian: 4, footway: 2, path: 1.6, track: 3, bridleway: 2, steps: 2, cycleway: 2.2,
};

export function roadWidth(tags: Tags): number {
  const tagged = parseMetres(tags.width);
  if (tagged && tagged < 40) return tagged;
  const lanes = parseCount(tags.lanes);
  const kind = ROAD_KIND[tags.highway];
  if (lanes && lanes >= 1 && kind !== "path") return lanes * 3.2 + (kind === "major" ? 1 : 0);
  return ROAD_WIDTH[tags.highway] ?? (tags.highway?.endsWith("_link") ? 6 : 5);
}

// ── Buildings ───────────────────────────────────────────────────────────────

const LEVEL_HEIGHT = 3.2;

/** Typical heights (metres) by building type when OpenStreetMap doesn't say: [lowest, highest]. */
const TYPICAL_HEIGHT: Record<string, [number, number]> = {
  house: [6, 8.5], detached: [6, 8.5], semidetached_house: [6, 8.5], terrace: [6.5, 10], residential: [7, 13],
  apartments: [12, 21], hotel: [12, 24], dormitory: [10, 15],
  commercial: [8, 16], retail: [5, 10], office: [12, 24], supermarket: [6, 9],
  industrial: [7, 11], warehouse: [7, 10], factory: [8, 12],
  school: [9, 13], university: [12, 18], college: [10, 15], hospital: [12, 22], civic: [9, 14], public: [9, 14],
  temple: [8, 14], church: [10, 16], mosque: [9, 15], religious: [8, 13],
  garage: [2.8, 3.4], garages: [2.8, 3.4], shed: [2.5, 3.2], hut: [2.6, 3.4], kiosk: [2.6, 3.2], cabin: [3, 4],
  roof: [3.5, 4.5], train_station: [8, 14], stadium: [14, 24],
};

export function buildingHeight(id: number, tags: Tags): { height: number; minHeight: number; levels?: number } {
  const levels = parseCount(tags["building:levels"]);
  const roofLevels = parseCount(tags["roof:levels"]) ?? 0;
  const minLevel = parseCount(tags["building:min_level"]);
  let height = parseMetres(tags.height);
  if (!height && levels !== undefined) height = Math.max(levels, 1) * LEVEL_HEIGHT + roofLevels * 1.6 + 0.6;
  if (!height) {
    const [lo, hi] = TYPICAL_HEIGHT[tags.building] ?? [6, 10];
    height = lo + (hi - lo) * jitter(id);
  }
  let minHeight = parseMetres(tags.min_height) ?? (minLevel !== undefined ? minLevel * LEVEL_HEIGHT : 0);
  // A roof on posts (petrol stations, market canopies): just the canopy.
  if (tags.building === "roof" && !minHeight) minHeight = Math.max(0, height - 0.6);
  height = Math.min(height, 600);
  minHeight = Math.min(minHeight, height - 0.3);
  return { height: round(height), minHeight: round(Math.max(0, minHeight)), levels };
}

// ── Areas, waterways, points of interest ────────────────────────────────────

export function areaKind(tags: Tags): AreaKind | null {
  const { leisure, landuse, natural, amenity } = tags;
  if (leisure === "park" || leisure === "garden" || leisure === "nature_reserve") return "park";
  if (leisure === "playground") return "playground";
  if (leisure === "pitch" || leisure === "sports_centre" || leisure === "track") return "pitch";
  if (natural === "water" || tags.water || landuse === "reservoir" || landuse === "basin" || leisure === "swimming_pool") return "water";
  if (landuse === "forest" || natural === "wood" || natural === "scrub") return "wood";
  if (landuse === "grass" || landuse === "recreation_ground" || landuse === "meadow" || landuse === "village_green" || natural === "grassland") return "grass";
  if (landuse === "cemetery" || amenity === "grave_yard") return "cemetery";
  if (amenity === "parking" && tags.parking !== "underground" && tags.parking !== "multi-storey") return "parking";
  if (tags.highway === "pedestrian" && tags.area === "yes") return "plaza";
  return null;
}

const WATERWAY_WIDTH: Record<string, number> = { river: 18, canal: 10, stream: 3, drain: 2, ditch: 1.5 };

export function poiKind(tags: Tags): PoiKind | null {
  const a = tags.amenity;
  if (a === "bench") return "bench";
  if (a === "waste_basket" || a === "waste_disposal" || a === "recycling") return "waste_basket";
  if (a === "bicycle_parking") return "bicycle_parking";
  if (tags.highway === "bus_stop" || (tags.public_transport === "platform" && tags.bus === "yes")) return "bus_stop";
  if (tags.highway === "crossing") return "crossing";
  if (tags.highway === "traffic_signals") return "traffic_signals";
  if (a === "place_of_worship") return "place_of_worship";
  if (a === "marketplace") return "marketplace";
  if (a === "school" || a === "college" || a === "university") return "school";
  if (a === "hospital" || a === "clinic") return "hospital";
  if (a === "restaurant" || a === "fast_food" || a === "cafe") return "food";
  if (a === "drinking_water") return "drinking_water";
  if (tags.shop) return "shop";
  if (tags.tourism === "attraction" || tags.tourism === "museum" || tags.historic) return "attraction";
  return null;
}

// ── Geometry ────────────────────────────────────────────────────────────────

interface Rect {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

/** Cut a polyline to a rectangle (Liang–Barsky per segment); returns the pieces inside. */
export function clipLine(points: Point[], r: Rect): Point[][] {
  const pieces: Point[][] = [];
  let current: Point[] = [];
  const flush = () => {
    if (current.length >= 2) pieces.push(current);
    current = [];
  };
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    let t0 = 0;
    let t1 = 1;
    let inside = true;
    for (const [p, q] of [
      [-dx, x0 - r.minX],
      [dx, r.maxX - x0],
      [-dz, z0 - r.minZ],
      [dz, r.maxZ - z0],
    ] as const) {
      if (p === 0) {
        if (q < 0) inside = false;
      } else {
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
      }
    }
    if (!inside || t0 > t1) {
      flush();
      continue;
    }
    const a: Point = [x0 + dx * t0, z0 + dz * t0];
    const b: Point = [x0 + dx * t1, z0 + dz * t1];
    if (current.length === 0) current.push(a);
    current.push(b);
    if (t1 < 1) flush();
  }
  flush();
  return pieces;
}

/** Cut a polygon ring to a rectangle (Sutherland–Hodgman). */
export function clipRing(ring: Point[], r: Rect): Point[] {
  const edges: [(p: Point) => boolean, (a: Point, b: Point) => Point][] = [
    [(p) => p[0] >= r.minX, (a, b) => lerpAt(a, b, (r.minX - a[0]) / (b[0] - a[0]))],
    [(p) => p[0] <= r.maxX, (a, b) => lerpAt(a, b, (r.maxX - a[0]) / (b[0] - a[0]))],
    [(p) => p[1] >= r.minZ, (a, b) => lerpAt(a, b, (r.minZ - a[1]) / (b[1] - a[1]))],
    [(p) => p[1] <= r.maxZ, (a, b) => lerpAt(a, b, (r.maxZ - a[1]) / (b[1] - a[1]))],
  ];
  let out = ring;
  for (const [inside, cross] of edges) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(cross(prev, cur));
        out.push(cur);
      } else if (inside(prev)) {
        out.push(cross(prev, cur));
      }
    }
    if (out.length === 0) break;
  }
  return out;
}

const lerpAt = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Drop a repeated closing point, so rings are stored open. */
function openRing(points: Point[]): Point[] {
  if (points.length > 1) {
    const [a, b] = [points[0], points[points.length - 1]];
    if (Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05) return points.slice(0, -1);
  }
  return points;
}

/** Join a relation's member ways into closed rings by matching their ends. */
export function assembleRings(lines: Point[][]): Point[][] {
  const near = (a: Point, b: Point) => Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05;
  const pool = lines.filter((l) => l.length >= 2).map((l) => [...l]);
  const rings: Point[][] = [];
  while (pool.length) {
    const ring = pool.shift()!;
    let grew = true;
    while (!near(ring[0], ring[ring.length - 1]) && grew) {
      grew = false;
      for (let i = 0; i < pool.length; i++) {
        const l = pool[i];
        const end = ring[ring.length - 1];
        if (near(end, l[0])) ring.push(...l.slice(1));
        else if (near(end, l[l.length - 1])) ring.push(...l.slice(0, -1).reverse());
        else continue;
        pool.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (near(ring[0], ring[ring.length - 1]) && ring.length >= 4) rings.push(openRing(ring));
  }
  return rings;
}

function centroid(ring: Point[]): Point {
  let x = 0;
  let z = 0;
  for (const p of ring) {
    x += p[0];
    z += p[1];
  }
  return [x / ring.length, z / ring.length];
}

function ringArea(ring: Point[]) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % ring.length];
    a += x0 * z1 - x1 * z0;
  }
  return Math.abs(a) / 2;
}

const roundPoints = (pts: Point[]): Point[] => pts.map(([x, z]) => [round(x), round(z)]);

// ── Conversion ──────────────────────────────────────────────────────────────

const isElement = (e: unknown): e is OsmElement =>
  typeof e === "object" && e !== null && typeof (e as OsmElement).id === "number" && ["node", "way", "relation"].includes((e as OsmElement).type);

export function convertOverpass(json: unknown, tile: TileId, fetchedAt = new Date().toISOString()): MapAreaData {
  const elements = (typeof json === "object" && json !== null && Array.isArray((json as { elements?: unknown }).elements)
    ? (json as { elements: unknown[] }).elements
    : []
  ).filter(isElement);

  const proj = projection(tileCorner(tile));
  const [w, h] = tileOffset(tile, { z: tile.z, x: tile.x + 1, y: tile.y + 1 });
  const inner: Rect = { minX: 0, minZ: 0, maxX: w, maxZ: h };
  const outer: Rect = { minX: -MARGIN, minZ: -MARGIN, maxX: w + MARGIN, maxZ: h + MARGIN };
  const local = (geom: (LatLon | null)[] | undefined): Point[] =>
    (geom ?? []).filter((g): g is LatLon => g !== null && Number.isFinite(g.lat) && Number.isFinite(g.lon)).map((g) => proj.toLocal(g));
  const owns = ([x, z]: Point) => x >= inner.minX && x < inner.maxX && z >= inner.minZ && z < inner.maxZ;

  const roads: MapRoad[] = [];
  const buildings: MapBuilding[] = [];
  const areas: MapArea[] = [];
  const waterways: MapWaterway[] = [];
  const pois: MapPoi[] = [];

  const addArea = (id: number, tags: Tags, rings: Point[][]) => {
    const kind = areaKind(tags);
    if (!kind || rings.length === 0) return;
    const clipped = rings.map((r) => clipRing(r, outer)).filter((r) => r.length >= 3);
    if (clipped.length === 0) return;
    areas.push({ id, kind, name: tags.name, rings: clipped.map(roundPoints) });
  };

  const addBuilding = (id: number, tags: Tags, outerRing: Point[], holes: Point[][]) => {
    if (outerRing.length < 3 || !owns(centroid(outerRing)) || ringArea(outerRing) < 4) return;
    buildings.push({
      id,
      footprint: roundPoints(outerRing),
      holes: holes.length ? holes.map(roundPoints) : undefined,
      ...buildingHeight(id, tags),
      kind: tags.building === "yes" ? "building" : tags.building,
      name: tags.name,
      colour: tags["building:colour"],
    });
  };

  for (const e of elements) {
    const tags = e.tags ?? {};
    if (e.type === "node") {
      const kind = poiKind(tags);
      const at = proj.toLocal(e);
      if (kind && owns(at)) pois.push({ id: e.id, kind, name: tags.name, at: roundPoints([at])[0] });
      continue;
    }

    if (e.type === "way") {
      const pts = local(e.geometry);
      if (pts.length < 2) continue;
      if (tags.building) {
        addBuilding(e.id, tags, openRing(pts), []);
      } else if (tags.highway && ROAD_KIND[tags.highway] && tags.area !== "yes") {
        if (tags.tunnel === "yes" || tags.tunnel === "building_passage" || tags.indoor === "yes") continue;
        const kind = ROAD_KIND[tags.highway];
        const width = round(roadWidth(tags));
        const layer = parseCount(tags.layer);
        for (const piece of clipLine(pts, outer)) {
          roads.push({
            id: e.id,
            highway: tags.highway,
            kind,
            name: tags.name,
            width,
            oneway: tags.oneway === "yes" || undefined,
            bridge: tags.bridge === "yes" || undefined,
            layer: layer || undefined,
            points: roundPoints(piece),
          });
        }
      } else if (tags.waterway && WATERWAY_WIDTH[tags.waterway] && tags.tunnel !== "culvert") {
        const width = parseMetres(tags.width) ?? WATERWAY_WIDTH[tags.waterway];
        for (const piece of clipLine(pts, outer)) {
          waterways.push({ id: e.id, kind: tags.waterway, name: tags.name, width: round(width), points: roundPoints(piece) });
        }
      } else {
        addArea(e.id, tags, [openRing(pts)]);
      }
      continue;
    }

    // Multipolygon relations: assemble the outer and inner rings.
    if (tags.type !== "multipolygon" || !e.members) continue;
    const outers = assembleRings(e.members.filter((m) => m.type === "way" && m.role !== "inner").map((m) => local(m.geometry)));
    const inners = assembleRings(e.members.filter((m) => m.type === "way" && m.role === "inner").map((m) => local(m.geometry)));
    if (tags.building) {
      for (const o of outers) addBuilding(e.id, tags, o, inners);
    } else {
      for (const o of outers) addArea(e.id, tags, [o, ...inners]);
    }
  }

  // Keep the biggest buildings if an area is extraordinarily dense.
  if (buildings.length > MAX_BUILDINGS) {
    buildings.sort((a, b) => ringArea(b.footprint) - ringArea(a.footprint));
    buildings.length = MAX_BUILDINGS;
  }

  return {
    version: MAP_FORMAT_VERSION,
    tile,
    size: [round(w), round(h)],
    roads,
    buildings,
    areas,
    waterways,
    pois,
    attribution: ATTRIBUTION,
    fetchedAt,
  };
}

/**
 * Overpass reports a query that ran out of time or memory in `remark` and
 * still answers 200 with whatever it had: such a response is incomplete.
 */
export function overpassFailure(json: unknown): string | null {
  const remark = typeof json === "object" && json !== null ? (json as { remark?: unknown }).remark : undefined;
  return typeof remark === "string" && /error|timed out|out of memory/i.test(remark) ? remark : null;
}

/** The Overpass QL query for an area: everything convertOverpass understands, with full geometry. */
export function overpassQuery(b: { south: number; west: number; north: number; east: number }, timeout = 90): string {
  const bbox = [b.south, b.west, b.north, b.east].map((v) => v.toFixed(7)).join(",");
  return `[out:json][timeout:${timeout}][bbox:${bbox}];
(
  way["highway"];
  way["building"];
  relation["building"]["type"="multipolygon"];
  way["leisure"~"^(park|garden|nature_reserve|playground|pitch|sports_centre|track|swimming_pool)$"];
  relation["leisure"~"^(park|garden|nature_reserve)$"]["type"="multipolygon"];
  way["landuse"~"^(grass|recreation_ground|meadow|village_green|forest|cemetery|reservoir|basin)$"];
  way["natural"~"^(water|wood|scrub|grassland)$"];
  relation["natural"~"^(water|wood)$"]["type"="multipolygon"];
  way["amenity"~"^(parking|grave_yard)$"];
  way["waterway"~"^(river|canal|stream|drain|ditch)$"];
  node["amenity"~"^(bench|waste_basket|waste_disposal|recycling|bicycle_parking|place_of_worship|marketplace|school|college|university|hospital|clinic|restaurant|fast_food|cafe|drinking_water)$"];
  node["highway"~"^(bus_stop|crossing|traffic_signals)$"];
  node["shop"];
  node["tourism"~"^(attraction|museum)$"];
);
out geom;`;
}
