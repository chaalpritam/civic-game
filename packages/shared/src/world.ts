/**
 * What every player in an area sees and changes together: planting (see
 * areaplanting for where the beds are) and the community challenge.
 */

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
