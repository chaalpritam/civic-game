import type { WorldState } from "./progress";

/**
 * Neighbourhood progression: the improvements that make up Thiru Nagar's
 * overall state. Goals that later phases will make playable are listed so
 * players can see what is coming.
 */
export interface CityGoal {
  id: string;
  title: string;
  /** False until the activity exists in the game. */
  available: boolean;
  done: (world: WorldState) => boolean;
}

export const CITY_GOALS: readonly CityGoal[] = [
  { id: "bharathi-clean", title: "Clean up Bharathi Street", available: true, done: (w) => w.bharathiClean },
  { id: "park-trees", title: "Plant trees in the park", available: false, done: () => false },
  { id: "footpaths", title: "Clear blocked footpaths", available: false, done: () => false },
  { id: "safe-crossings", title: "Help people cross safely", available: false, done: () => false },
  { id: "sannathi-street", title: "Restore Sannathi Street", available: false, done: () => false },
];

export function cityProgress(world: WorldState) {
  const done = CITY_GOALS.filter((g) => g.done(world)).length;
  return { done, total: CITY_GOALS.length };
}

/** Totals across every player, from GET /v1/city. */
export interface CommunityStats {
  players: number;
  litterSorted: number;
  missionsCompleted: number;
  streetsCleaned: number;
}
