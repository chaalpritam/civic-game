/**
 * The shared neighbourhood: what every player sees and changes together.
 * Positions are world metres (x east, z south), matching the web layout.
 */

export interface TreeSpot {
  id: string;
  x: number;
  z: number;
}

/** Empty beds in Thiru Nagar Park waiting for saplings (clear of paths, stage and playground). */
export const TREE_SPOTS: readonly TreeSpot[] = [
  { id: "t1", x: -4, z: 3.8 },
  { id: "t2", x: -9, z: 3.4 },
  { id: "t3", x: -14, z: 3 },
  { id: "t4", x: -4.5, z: 13.5 },
  { id: "t5", x: -9.5, z: 14.2 },
  { id: "t6", x: 4.5, z: -5 },
  { id: "t7", x: 13.5, z: -13.5 },
  { id: "t8", x: 9, z: -15 },
];

export const PLANTING = {
  /** Seconds for one player to plant a sapling. */
  seconds: 4,
  /** Planting speeds up with each helper, up to this many people. */
  maxHelpers: 3,
  /** How close (m) a player must stand to a spot to plant it. */
  range: 2.4,
  /** Seconds for a sapling to grow into a full tree. */
  growSeconds: 300,
} as const;

export function treeSpotById(id: string): TreeSpot | undefined {
  return TREE_SPOTS.find((s) => s.id === id);
}

/** Planting progress gained per second with `planters` people working together. */
export function plantingRate(planters: number): number {
  return Math.min(planters, PLANTING.maxHelpers) / PLANTING.seconds;
}

/** 0 (just planted) to 1 (fully grown). */
export function treeGrowth(plantedAt: number, now: number): number {
  return Math.min(1, Math.max(0, (now - plantedAt) / 1000 / PLANTING.growSeconds));
}

export interface ChallengeDef {
  id: string;
  title: string;
  description: string;
  /** Total contributions needed from everyone. */
  goal: number;
  /** Most any one player can contribute, so no single player can carry it. */
  perPlayerCap: number;
  /** Shown when the goal is reached. */
  reward: string;
}

/** The current community challenge: everyone's correctly sorted waste counts. */
export const COMMUNITY_CHALLENGE: ChallengeDef = {
  id: "swachh-thiru-nagar-1",
  title: "Swachh Thiru Nagar",
  description: "Sort 36 pieces of waste together, across every player.",
  goal: 36,
  perPlayerCap: 12,
  reward: "Festival lights go up across the neighbourhood.",
};

/**
 * Each area's community challenge: everyone's correctly sorted waste in that
 * area counts toward one goal. Rows are created the first time anyone plays
 * there.
 */
export function areaChallenge(area: string): ChallengeDef {
  return {
    id: `sort-${area}`,
    title: "Swachh streets",
    description: "Sort 36 pieces of waste together, across everyone in this area.",
    goal: 36,
    perPlayerCap: 12,
    reward: "Festival lights go up along the street.",
  };
}
