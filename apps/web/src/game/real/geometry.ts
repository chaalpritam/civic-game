import { BufferGeometry, Color, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import type { MapBuilding, Point } from "@civic/shared";

/**
 * Geometry for real places, built straight from map data into a handful of
 * merged meshes (one per material), so a whole area draws in a few calls.
 * Everything is in area metres: x east, z south, y up.
 */

class Builder {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly colors: number[] = [];

  vertex(x: number, y: number, z: number, n: [number, number, number], u = 0, v = 0, c?: Color) {
    this.positions.push(x, y, z);
    this.normals.push(n[0], n[1], n[2]);
    this.uvs.push(u, v);
    if (c) this.colors.push(c.r, c.g, c.b);
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    if (this.colors.length) g.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    g.computeBoundingSphere();
    return g;
  }
}

const UP: [number, number, number] = [0, 1, 0];
const DOWN: [number, number, number] = [0, -1, 0];

/** Add a horizontal triangle facing up (or down), fixing its winding whatever order it came in. */
function flatTriangle(b: Builder, a: Point, p: Point, q: Point, y: number, uvScale: number, c?: Color, down = false) {
  // In x–z with y up, a triangle faces up when (p - a) × (q - a) has a negative cross in (x, z).
  const cross = (p[0] - a[0]) * (q[1] - a[1]) - (p[1] - a[1]) * (q[0] - a[0]);
  const [s, t] = (cross < 0) !== down ? [p, q] : [q, p];
  for (const v of [a, s, t]) b.vertex(v[0], y, v[1], down ? DOWN : UP, v[0] / uvScale, v[1] / uvScale, c);
}

/** Signed area in x–z: positive for the orientation whose outward edge normal is (dz, -dx). */
export function signedArea(ring: Point[]) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % ring.length];
    a += x0 * z1 - x1 * z0;
  }
  return a / 2;
}

function triangulate(rings: Point[][]): [Point, Point, Point][] {
  const [outer, ...holes] = rings.map((r) => r.map(([x, z]) => new Vector2(x, z)));
  if (!outer || outer.length < 3) return [];
  const flat = [outer, ...holes].flat();
  return ShapeUtils.triangulateShape(outer, holes).map(
    (t) => t.map((i) => [flat[i].x, flat[i].y] as Point) as [Point, Point, Point],
  );
}

/** Filled polygons (parks, water, plazas) lying flat at height y. */
export function polygonGeometry(polygons: Point[][][], y: number, uvScale = 4) {
  const b = new Builder();
  for (const rings of polygons) for (const [p, q, r] of triangulate(rings)) flatTriangle(b, p, q, r, y, uvScale);
  return b.geometry();
}

/**
 * Flat strips along polylines (roads, footpaths), with round joins and ends
 * so bends and junctions have no gaps. UVs are in world metres / uvScale.
 */
export function ribbonGeometry(lines: { points: Point[]; width: number }[], y: number, uvScale = 4) {
  const b = new Builder();
  const SEGMENTS = 10;
  for (const { points, width } of lines) {
    const h = width / 2;
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 1e-3) continue;
      const nx = (-(z1 - z0) / len) * h;
      const nz = ((x1 - x0) / len) * h;
      const a: Point = [x0 + nx, z0 + nz];
      const bb: Point = [x0 - nx, z0 - nz];
      const c: Point = [x1 - nx, z1 - nz];
      const d: Point = [x1 + nx, z1 + nz];
      flatTriangle(b, a, bb, c, y, uvScale);
      flatTriangle(b, a, c, d, y, uvScale);
    }
    // Round joins and caps: a disc at every vertex.
    for (const [x, z] of points) {
      for (let k = 0; k < SEGMENTS; k++) {
        const t0 = (k / SEGMENTS) * Math.PI * 2;
        const t1 = ((k + 1) / SEGMENTS) * Math.PI * 2;
        flatTriangle(b, [x, z], [x + Math.cos(t0) * h, z + Math.sin(t0) * h], [x + Math.cos(t1) * h, z + Math.sin(t1) * h], y, uvScale);
      }
    }
  }
  return b.geometry();
}

/** Window bays: 3 m wide, 3.2 m (one floor) tall, matching the story city's window texture. */
const BAY = 3;
const FLOOR = 3.2;

/** Chennai's pastel walls, picked per building so a street has variety. */
export const WALL_COLOURS = ["#e8d8b8", "#f1c6a8", "#cfe0d3", "#e7c7c9", "#d6dbe9", "#f3e3a6", "#e0cdb6", "#c9d8e4", "#f0d2b0", "#dcd2c4"];

/**
 * A mapped building:colour, if three understands it. Mappers write CSS names
 * ("white", "Off white", "light_grey") and hex; anything else (setStyle would
 * only warn) falls back to the palette.
 */
function mappedColour(colour: string): Color | null {
  const s = colour.trim().toLowerCase();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) return new Color(s);
  const name = s.replace(/[\s_-]+/g, "").replace("grey", "gray");
  return name in Color.NAMES ? new Color(name) : null;
}

export function wallColour(b: MapBuilding): Color {
  return (b.colour && mappedColour(b.colour)) || new Color(WALL_COLOURS[Math.abs(b.id) % WALL_COLOURS.length]);
}

/**
 * Buildings as two merged meshes: walls (vertex-coloured, with UVs that tile
 * one window bay per 3 m × 3.2 m) and roofs (flat, a shade darker; canopies
 * also get an underside).
 */
export function buildingGeometry(buildings: MapBuilding[]) {
  const walls = new Builder();
  const roofs = new Builder();
  const roof = new Color();

  for (const bld of buildings) {
    const colour = wallColour(bld);
    roof.copy(colour).multiplyScalar(0.82);
    // Outer rings run so (dz, -dx) points outward; holes the other way, so their walls face the courtyard.
    const outer = signedArea(bld.footprint) > 0 ? bld.footprint : [...bld.footprint].reverse();
    const holes = (bld.holes ?? []).map((h) => (signedArea(h) < 0 ? h : [...h].reverse()));
    const y0 = bld.minHeight;
    const y1 = bld.height;

    for (const ring of [outer, ...holes]) {
      let u = 0;
      for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i];
        const [bx, bz] = ring[(i + 1) % ring.length];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 1e-3) continue;
        const n: [number, number, number] = [(bz - az) / len, 0, -(bx - ax) / len];
        const u0 = u / BAY;
        const u1 = (u + len) / BAY;
        const v0 = y0 / FLOOR;
        const v1 = y1 / FLOOR;
        // Two triangles per wall, wound to face outward.
        walls.vertex(ax, y0, az, n, u0, v0, colour);
        walls.vertex(ax, y1, az, n, u0, v1, colour);
        walls.vertex(bx, y0, bz, n, u1, v0, colour);
        walls.vertex(bx, y0, bz, n, u1, v0, colour);
        walls.vertex(ax, y1, az, n, u0, v1, colour);
        walls.vertex(bx, y1, bz, n, u1, v1, colour);
        u += len;
      }
    }

    for (const [p, q, r] of triangulate([outer, ...holes])) {
      flatTriangle(roofs, p, q, r, y1, 4, roof);
      if (y0 > 0.5) flatTriangle(roofs, p, q, r, y0, 4, roof, true);
    }
  }
  return { walls: walls.geometry(), roofs: roofs.geometry() };
}
