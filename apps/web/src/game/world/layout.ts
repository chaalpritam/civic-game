/**
 * Deterministic neighbourhood layout.
 *
 * Pure data with no Three.js or React: the renderer, the physics colliders, the
 * map and (later) the multiplayer server all read the same seeded layout, so
 * every client builds the same world.
 */

import {
  CURRENT_CITY,
  ERI_ROAD_NAMES_X,
  ERI_ROAD_NAMES_Z,
  LAKE_NAME,
  MARKET_NAME,
  NEIGHBOURHOOD,
  PARK_NAME,
  ROAD_NAMES_X,
  ROAD_NAMES_Z,
  TEMPLE_NAME,
  neighbourhoodAt,
} from "@civic/shared";

export type Side = "n" | "s" | "e" | "w";

export interface Building {
  id: string;
  x: number;
  z: number;
  w: number; // size along x
  d: number; // size along z
  h: number;
  color: string;
  roofTank: boolean;
  shopSides: Side[];
  awning: string;
  sign: string;
  /** Backdrop buildings sit outside the playable area and have no collider. */
  backdrop?: boolean;
}

export interface Road {
  id: string;
  name: string;
  /** "x": the road runs along the x axis at z = center. "z": along z at x = center. */
  axis: "x" | "z";
  center: number;
  /** Extent along the road's axis: a street can change name at a neighbourhood boundary. */
  from: number;
  to: number;
}

export type BlockKind = "residential" | "park" | "temple" | "market" | "lake";

export interface Block {
  id: string;
  col: number;
  row: number;
  cx: number;
  cz: number;
  kind: BlockKind;
}

export interface StreetLight {
  x: number;
  z: number;
  /** Rotation about y; the lamp arm points along local +z, toward the road. */
  rot: number;
}

export interface Tree {
  x: number;
  z: number;
  scale: number;
  tint: number;
}

export interface Vehicle {
  kind: "auto" | "car";
  x: number;
  z: number;
  rot: number;
  color: string;
}

export interface SimpleProp {
  x: number;
  z: number;
  rot: number;
}

export const CITY = {
  /** Blocks west to east (Thiru Nagar is columns 0–2, Eri Karai 3–5) and north to south. */
  cols: 6,
  rows: 3,
  block: 40,
  road: 10,
  sidewalk: 3,
  curb: 0.2,
  seed: 1729,
} as const;

export const PITCH = CITY.block + CITY.road; // 50
/** Thiru Nagar's park sits at the origin; the grid starts 75 m west and north of it. */
const ORIGIN = -(3 * PITCH) / 2; // -75
export const INNER = CITY.block - CITY.sidewalk * 2; // 34: lot size inside the footpath

/** The playable area: the outer edges of the outermost roads. */
export const BOUNDS = CURRENT_CITY.bounds;
/** x of each north–south road, and z of each east–west road. */
export const roadXs = Array.from({ length: CITY.cols + 1 }, (_, i) => ORIGIN + i * PITCH);
export const roadZs = Array.from({ length: CITY.rows + 1 }, (_, i) => ORIGIN + i * PITCH);
export const blockCenter = (i: number) => ORIGIN + PITCH / 2 + i * PITCH;
/** The north–south road on the Thiru Nagar / Eri Karai boundary. */
export const BOUNDARY_X = roadXs[3];

export { NEIGHBOURHOOD, PARK_NAME, TEMPLE_NAME, LAKE_NAME, MARKET_NAME };

export const SPAWN = { x: 2, y: 1.4, z: 18 };
export const NOTICE_BOARD = { x: -3, z: 17.7 };

export const PARK = {
  stage: { x: -10, z: 8, w: 8, d: 5, h: 1.2 },
  swings: { x: 8, z: -10 },
  slide: { x: 13, z: -5 },
};


const WALL_COLORS = [
  "#f2c6c2", // rose
  "#bfe3cf", // mint
  "#bcd7ee", // sky
  "#f3d98b", // turmeric
  "#f4ead6", // cream
  "#e3a587", // terracotta
  "#d8c9ea", // lavender
  "#f7b267", // mango
  "#cfe8a9", // lime wash
];
const AWNINGS = ["#2a9d8f", "#e76f51", "#264653", "#e9c46a", "#d62828", "#3a86ff", "#8338ec"];
const SIGNS = ["#ffd166", "#06d6a0", "#ef476f", "#118ab2", "#ffffff", "#f78c6b"];

/** Small seeded PRNG: the same seed always gives the same sequence. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CityLayout {
  roads: Road[];
  blocks: Block[];
  buildings: Building[];
  lights: StreetLight[];
  trees: Tree[];
  vehicles: Vehicle[];
  benches: SimpleProp[];
  bins: SimpleProp[];
}

function blockKind(col: number, row: number): BlockKind {
  if (col === 1 && row === 1) return "park";
  if (col === 2 && row === 0) return "temple";
  if (col === 3 && row === 1) return "market";
  if (col === 4 && row === 1) return "lake";
  return "residential";
}

/** Eri Karai's lake: water radius inside its block, and the walking path around it. */
export const LAKE = { r: 12.5, path: 15.2 };

type Rand = () => number;

/** Buildings on a block's 3×3 lots, with a shade tree in the middle courtyard. */
function blockBuildings(b: Block, rand: Rand, buildings: Building[], trees: Tree[]) {
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const cell = INNER / 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 1 && c === 1) {
        // Courtyard: a shade tree.
        trees.push({ x: b.cx + (rand() - 0.5) * 3, z: b.cz + (rand() - 0.5) * 3, scale: 1.1 + rand() * 0.3, tint: rand() });
        continue;
      }
      // The temple block keeps only its northern row; the gopuram fills the rest.
      if (b.kind === "temple" && r > 0) continue;

      const faces: Side[] = [];
      if (r === 0) faces.push("n");
      if (r === 2) faces.push("s");
      if (c === 0) faces.push("w");
      if (c === 2) faces.push("e");

      const gapX = 0.3 + rand() * 1.4;
      const gapZ = 0.3 + rand() * 1.4;
      const w = cell - gapX;
      const d = cell - gapZ;
      // Push frontage toward the footpath so the street wall stays continuous.
      let x = b.cx + (c - 1) * cell;
      let z = b.cz + (r - 1) * cell;
      if (faces.includes("w")) x -= gapX / 2;
      if (faces.includes("e")) x += gapX / 2;
      if (faces.includes("n")) z -= gapZ / 2;
      if (faces.includes("s")) z += gapZ / 2;

      const tall = rand() < 0.12;
      const floors = tall ? 6 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 4);
      buildings.push({
        id: `${b.id}-${r}${c}`,
        x,
        z,
        w,
        d,
        h: floors * 3.2 + 0.4,
        color: pick(WALL_COLORS),
        roofTank: rand() < 0.75,
        shopSides: faces.filter(() => rand() < 0.7),
        awning: pick(AWNINGS),
        sign: pick(SIGNS),
      });
    }
  }
}

/**
 * Backdrop buildings in a ring just outside a rectangle, so the city feels
 * enclosed. Returns nothing when `out` is null: it then only advances `rand`.
 */
function backdropRing(
  rect: { minX: number; maxX: number; minZ: number; maxZ: number },
  rand: Rand,
  out: Building[] | null,
) {
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const midX = (rect.minX + rect.maxX) / 2;
  const midZ = (rect.minZ + rect.maxZ) / 2;
  const halfX = (rect.maxX - rect.minX) / 2;
  const halfZ = (rect.maxZ - rect.minZ) / 2;
  for (let side = 0; side < 4; side++) {
    const horizontal = side < 2;
    const sign = side % 2 === 0 ? -1 : 1;
    const half = horizontal ? halfX : halfZ;
    const ringInner = (horizontal ? halfZ : halfX) + 3;
    let t = -half - 20;
    while (t < half + 20) {
      const width = 8 + rand() * 8;
      const depth = 10 + rand() * 8;
      const along = t + width / 2;
      const dist = ringInner + depth / 2 + rand() * 2;
      const h = 8 + rand() * 26;
      const building: Building = {
        id: `bd${side}-${Math.round(t)}`,
        x: horizontal ? midX + along : midX + sign * dist,
        z: horizontal ? midZ + sign * dist : midZ + along,
        w: horizontal ? width : depth,
        d: horizontal ? depth : width,
        h,
        color: pick(WALL_COLORS),
        roofTank: rand() < 0.5,
        shopSides: [],
        awning: "#000",
        sign: "#000",
        backdrop: true,
      };
      out?.push(building);
      t += width + 0.5 + rand() * 1.5;
    }
  }
}

/** Street lights, footpath trees and bins along every side of a block. */
function blockFurniture(b: Block, rand: Rand, lights: StreetLight[], trees: Tree[], bins: SimpleProp[]) {
  const edge = CITY.block / 2 - 0.55;
  const sides: { side: Side; nx: number; nz: number }[] = [
    { side: "n", nx: 0, nz: -1 },
    { side: "s", nx: 0, nz: 1 },
    { side: "e", nx: 1, nz: 0 },
    { side: "w", nx: -1, nz: 0 },
  ];
  for (const s of sides) {
    const rot = Math.atan2(s.nx, s.nz);
    const tx = -s.nz; // tangent along the footpath
    const tz = s.nx;
    for (const t of [-14, 0, 14]) {
      lights.push({ x: b.cx + s.nx * edge + tx * t, z: b.cz + s.nz * edge + tz * t, rot });
    }
    for (const t of [-7, 7]) {
      if (rand() < 0.25) continue;
      trees.push({ x: b.cx + s.nx * (edge - 0.3) + tx * t, z: b.cz + s.nz * (edge - 0.3) + tz * t, scale: 0.85 + rand() * 0.35, tint: rand() });
    }
    if (rand() < 0.5) {
      const t = rand() < 0.5 ? -3.5 : 3.5;
      bins.push({ x: b.cx + s.nx * (edge - 0.2) + tx * t, z: b.cz + s.nz * (edge - 0.2) + tz * t, rot });
    }
  }
}

function generate(): CityLayout {
  const halfRoad = CITY.road / 2;
  const roads: Road[] = [
    // East–west streets change name at the neighbourhood boundary.
    ...roadZs.map((c, i) => ({ id: `rx${i}`, name: ROAD_NAMES_X[i], axis: "x" as const, center: c, from: BOUNDS.minX, to: BOUNDARY_X + halfRoad })),
    ...roadZs.map((c, i) => ({ id: `ex${i}`, name: ERI_ROAD_NAMES_X[i], axis: "x" as const, center: c, from: BOUNDARY_X + halfRoad, to: BOUNDS.maxX })),
    ...roadXs.map((c, i) => ({
      id: `rz${i}`,
      name: i < ROAD_NAMES_Z.length ? ROAD_NAMES_Z[i] : ERI_ROAD_NAMES_Z[i - ROAD_NAMES_Z.length],
      axis: "z" as const,
      center: c,
      from: BOUNDS.minZ,
      to: BOUNDS.maxZ,
    })),
  ];

  // Thiru Nagar's blocks first, in their original order, then Eri Karai's.
  const blocks: Block[] = [];
  for (const [fromCol, toCol] of [[0, 3], [3, CITY.cols]]) {
    for (let row = 0; row < CITY.rows; row++) {
      for (let col = fromCol; col < toCol; col++) {
        blocks.push({ id: `b${col}${row}`, col, row, cx: blockCenter(col), cz: blockCenter(row), kind: blockKind(col, row) });
      }
    }
  }
  const thiru = blocks.filter((b) => b.col < 3);
  const eri = blocks.filter((b) => b.col >= 3);
  const built = (b: Block) => b.kind !== "park" && b.kind !== "market" && b.kind !== "lake";

  const buildings: Building[] = [];
  const trees: Tree[] = [];
  const lights: StreetLight[] = [];
  const bins: SimpleProp[] = [];

  // Thiru Nagar consumes its random stream exactly as it did before the city
  // grew (including the old 160 m backdrop ring, now only skipped over), so
  // its buildings and footpath trees stay where players know them.
  const rand = mulberry32(CITY.seed);
  for (const b of thiru) if (built(b)) blockBuildings(b, rand, buildings, trees);
  backdropRing({ minX: -80, maxX: 80, minZ: -80, maxZ: 80 }, rand, null);
  for (const b of thiru) blockFurniture(b, rand, lights, trees, bins);

  // Park trees, avoiding the stage (south-west) and playground (north-east).
  const parkTreeSpots: [number, number][] = [
    [-13, -13], [-6, -14], [-14, -6], [-7, -7], [-12, -1.5],
    [13, 13], [6, 14], [14, 6], [7, 7], [12, 1.8],
    [3.5, -15], [-15, 13.5], [4, 4], [-4, -3.5],
  ];
  for (const [x, z] of parkTreeSpots) trees.push({ x, z, scale: 1.1 + rand() * 0.5, tint: rand() });

  const benches: SimpleProp[] = [
    { x: 2.4, z: 9, rot: -Math.PI / 2 },
    { x: -2.4, z: -9, rot: Math.PI / 2 },
    { x: 9, z: 2.4, rot: Math.PI },
    { x: -9, z: -2.4, rot: 0 },
  ];
  bins.push({ x: 2.2, z: 15.8, rot: 0 }, { x: -2.2, z: -15.8, rot: Math.PI }, { x: 2.2, z: 2.2, rot: 0 });

  // Eri Karai has its own stream.
  const randE = mulberry32(CITY.seed + 101);
  for (const b of eri) if (built(b)) blockBuildings(b, randE, buildings, trees);
  for (const b of eri) blockFurniture(b, randE, lights, trees, bins);
  // Shade trees ring the lake path, with benches facing the water.
  const lake = blocks.find((b) => b.kind === "lake")!;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const r = LAKE.path + 1.6;
    trees.push({ x: lake.cx + Math.cos(a) * r, z: lake.cz + Math.sin(a) * r, scale: 1 + randE() * 0.4, tint: randE() });
  }
  for (const a of [0.65, 2.25, 3.85, 5.45]) {
    const r = LAKE.path + 0.9;
    benches.push({ x: lake.cx + Math.cos(a) * r, z: lake.cz + Math.sin(a) * r, rot: Math.PI / 2 - a });
  }

  // The real backdrop surrounds the whole city.
  backdropRing(BOUNDS, mulberry32(CITY.seed + 202), buildings);

  const vehicles: Vehicle[] = [
    { kind: "auto", x: 9, z: 21.4, rot: Math.PI / 2, color: "#f5c518" },
    { kind: "auto", x: 13, z: 21.4, rot: Math.PI / 2, color: "#f5c518" },
    { kind: "car", x: -12, z: 21.5, rot: -Math.PI / 2, color: "#d9d9d9" },
    { kind: "car", x: 21.5, z: -8, rot: 0, color: "#c0392b" },
    { kind: "auto", x: 46, z: -21.4, rot: Math.PI / 2, color: "#f5c518" },
    { kind: "car", x: -28.5, z: 40, rot: Math.PI, color: "#2e86de" },
    { kind: "auto", x: -21.4, z: -44, rot: 0, color: "#f5c518" },
    { kind: "car", x: 55, z: 28.5, rot: Math.PI / 2, color: "#ffffff" },
    // Eri Karai: parked on the far side of the market's roads, clear of the traffic lanes.
    { kind: "auto", x: 96, z: 28.6, rot: Math.PI / 2, color: "#f5c518" },
    { kind: "auto", x: 104, z: -28.6, rot: -Math.PI / 2, color: "#2e7d32" },
    { kind: "car", x: 128.5, z: 40, rot: Math.PI, color: "#8e44ad" },
    { kind: "car", x: 190, z: -28.5, rot: Math.PI / 2, color: "#d9d9d9" },
  ];

  return { roads, blocks, buildings, lights, trees, vehicles, benches, bins };
}

export const LAYOUT: CityLayout = generate();

/** Human-readable place name for a world position, for the HUD and map. */
export function locate(x: number, z: number): string {
  const halfRoad = CITY.road / 2;
  for (const r of LAYOUT.roads) {
    const across = r.axis === "x" ? z : x;
    const along = r.axis === "x" ? x : z;
    if (Math.abs(across - r.center) <= halfRoad && along >= r.from && along <= r.to) return r.name;
  }
  for (const b of LAYOUT.blocks) {
    if (Math.abs(x - b.cx) <= CITY.block / 2 && Math.abs(z - b.cz) <= CITY.block / 2) {
      if (b.kind === "park") return PARK_NAME;
      if (b.kind === "temple") return TEMPLE_NAME;
      if (b.kind === "lake") return LAKE_NAME;
      if (b.kind === "market") return MARKET_NAME;
    }
  }
  return neighbourhoodAt(x).name;
}

/** Height of the walkable surface at a point: raised blocks (footpaths, lots) or the road. */
export function groundY(x: number, z: number): number {
  const half = CITY.block / 2;
  for (const b of LAYOUT.blocks) {
    if (Math.abs(x - b.cx) <= half && Math.abs(z - b.cz) <= half) return CITY.curb;
  }
  return 0;
}
