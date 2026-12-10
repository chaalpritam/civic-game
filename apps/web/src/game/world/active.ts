/**
 * The world the player is in: a real place built from map data. The player, HUD and maps ask this rather than a
 * particular world's layout.
 */
export interface ActiveWorld {
  spawn: { x: number; y: number; z: number };
  /** Walking surface height at a point (kerbs, footpaths). */
  groundY: (x: number, z: number) => number;
  /** The street or landmark name at a point. */
  locate: (x: number, z: number) => string;
  /** The neighbourhood at a point, greeted with a banner when entered. */
  district: (x: number, z: number) => { name: string; tagline: string };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/** Before a place has loaded: flat, empty ground. */
const NOWHERE: ActiveWorld = {
  spawn: { x: 0, y: 0, z: 0 },
  groundY: () => 0,
  locate: () => "",
  district: () => ({ name: "", tagline: "" }),
  bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
};

let current: ActiveWorld = NOWHERE;

export const activeWorld = () => current;

export function setActiveWorld(world: ActiveWorld) {
  current = world;
}
