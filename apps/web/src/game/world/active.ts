import { neighbourhoodAt } from "@civic/shared";
import { BOUNDS, SPAWN, groundY, locate } from "./layout";

/**
 * The world the player is in: the hand-built story city, or a real place
 * built from map data. The player, HUD and maps ask this rather than a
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

export const STORY_WORLD: ActiveWorld = {
  spawn: SPAWN,
  groundY,
  locate,
  district: (x) => neighbourhoodAt(x),
  bounds: BOUNDS,
};

let current: ActiveWorld = STORY_WORLD;

export const activeWorld = () => current;

export function setActiveWorld(world: ActiveWorld) {
  current = world;
}
