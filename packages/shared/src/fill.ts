import type { MapAreaData, MapBuilding, Point } from "./mapdata";

/**
 * OpenStreetMap is patchy in many cities (Chennai maps a fraction of its
 * buildings), which would leave real streets lined with empty lots. This
 * fills the gaps: an occupancy grid marks roads with their footpaths, mapped
 * buildings, parks and water, then generated buildings take any empty
 * frontage along real streets. Where the map is complete there is no room
 * left, so it adds little. Deterministic per area.
 */

const CELL = 1.5;
const FOOTPATH = 2.4;
const GAP = 1;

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

class Grid {
  readonly cols: number;
  readonly rows: number;
  private readonly cells: Uint8Array;

  constructor(readonly w: number, readonly h: number) {
    this.cols = Math.ceil(w / CELL);
    this.rows = Math.ceil(h / CELL);
    this.cells = new Uint8Array(this.cols * this.rows);
  }

  private index(x: number, z: number) {
    const c = Math.floor(x / CELL);
    const r = Math.floor(z / CELL);
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c;
  }

  /** Outside the area counts as taken, so generated buildings stay inside. */
  taken(x: number, z: number) {
    const i = this.index(x, z);
    return i < 0 || this.cells[i] === 1;
  }

  /** Mark every cell whose centre passes `inside`, within a bounding box. */
  fill(minX: number, minZ: number, maxX: number, maxZ: number, inside: (x: number, z: number) => boolean) {
    const c0 = Math.max(0, Math.floor(minX / CELL));
    const c1 = Math.min(this.cols - 1, Math.floor(maxX / CELL));
    const r0 = Math.max(0, Math.floor(minZ / CELL));
    const r1 = Math.min(this.rows - 1, Math.floor(maxZ / CELL));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (inside((c + 0.5) * CELL, (r + 0.5) * CELL)) this.cells[r * this.cols + c] = 1;
      }
    }
  }
}

function distToSegment(x: number, z: number, a: Point, b: Point) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2)) : 0;
  return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
}

export function pointInRing(x: number, z: number, ring: Point[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function bbox(points: Point[], pad = 0) {
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of points) {
    minX = Math.min(minX, x);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxZ = Math.max(maxZ, z);
  }
  return [minX - pad, minZ - pad, maxX + pad, maxZ + pad] as const;
}

function markPolygon(grid: Grid, ring: Point[], pad: number) {
  const [minX, minZ, maxX, maxZ] = bbox(ring, pad);
  grid.fill(minX, minZ, maxX, maxZ, (x, z) => {
    if (pointInRing(x, z, ring)) return true;
    if (pad <= 0) return false;
    for (let i = 0; i < ring.length; i++) if (distToSegment(x, z, ring[i], ring[(i + 1) % ring.length]) < pad) return true;
    return false;
  });
}

function markLine(grid: Grid, points: Point[], half: number) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const [minX, minZ, maxX, maxZ] = bbox([a, b], half);
    grid.fill(minX, minZ, maxX, maxZ, (x, z) => distToSegment(x, z, a, b) < half);
  }
}

/** Generated buildings for the empty frontage of an area's streets. */
export function fillStreets(area: MapAreaData): MapBuilding[] {
  const [w, h] = area.size;
  const grid = new Grid(w, h);
  const rand = rng(area.tile.x * 73856093 ^ area.tile.y * 19349663);

  for (const r of area.roads) {
    const driven = r.kind === "major" || r.kind === "street" || r.kind === "service";
    markLine(grid, r.points, r.width / 2 + (driven ? FOOTPATH : 0.6));
  }
  for (const b of area.buildings) markPolygon(grid, b.footprint, GAP);
  for (const a of area.areas) if (a.rings[0]) markPolygon(grid, a.rings[0], 0.5);
  for (const wv of area.waterways) markLine(grid, wv.points, wv.width / 2 + 2);
  for (const p of area.pois) markLine(grid, [p.at, p.at], 1.5);

  const out: MapBuilding[] = [];
  for (const road of area.roads) {
    if (road.kind !== "major" && road.kind !== "street") continue;
    const major = road.kind === "major";
    for (let i = 0; i < road.points.length - 1; i++) {
      const a = road.points[i];
      const b = road.points[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 8) continue;
      const ux = (b[0] - a[0]) / len;
      const uz = (b[1] - a[1]) / len;
      for (const side of [1, -1]) {
        // Left-hand normal times side: which side of the street this lot faces.
        const nx = -uz * side;
        const nz = ux * side;
        const setback = road.width / 2 + FOOTPATH + 0.4;
        let s = 2;
        while (s < len - 4) {
          const front = 7 + rand() * 9;
          const depth = 8 + rand() * (major ? 12 : 8);
          const s1 = Math.min(len - 1, s + front);
          const corners: Point[] = [
            [a[0] + ux * s + nx * setback, a[1] + uz * s + nz * setback],
            [a[0] + ux * s1 + nx * setback, a[1] + uz * s1 + nz * setback],
            [a[0] + ux * s1 + nx * (setback + depth), a[1] + uz * s1 + nz * (setback + depth)],
            [a[0] + ux * s + nx * (setback + depth), a[1] + uz * s + nz * (setback + depth)],
          ];
          if (s1 - s > 5 && lotIsFree(grid, corners)) {
            const id = -(out.length + 1);
            const floors = major ? 3 + Math.floor(rand() * 4) : 2 + Math.floor(rand() * 3);
            out.push({
              id,
              footprint: corners.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as Point),
              height: Math.round((floors * 3.2 + 0.6) * 10) / 10,
              minHeight: 0,
              levels: floors,
              kind: "filler",
            });
            markPolygon(grid, corners, GAP);
          }
          s = s1 + 0.6 + rand() * 1.4;
        }
      }
    }
  }
  return out;
}

/** True when every sample point across the lot is unclaimed. */
function lotIsFree(grid: Grid, corners: Point[]) {
  const [p0, p1, , p3] = corners;
  const ex = [p1[0] - p0[0], p1[1] - p0[1]];
  const ey = [p3[0] - p0[0], p3[1] - p0[1]];
  const nx = Math.max(2, Math.ceil(Math.hypot(ex[0], ex[1]) / CELL) + 1);
  const ny = Math.max(2, Math.ceil(Math.hypot(ey[0], ey[1]) / CELL) + 1);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const s = i / (nx - 1);
      const t = j / (ny - 1);
      if (grid.taken(p0[0] + ex[0] * s + ey[0] * t, p0[1] + ex[1] * s + ey[1] * t)) return false;
    }
  }
  return true;
}
