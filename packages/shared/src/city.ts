import type { WorldState } from "./progress";
import { TREE_SPOTS } from "./world";

/** What the city goals need to know about the shared world. */
export interface SharedProgressView {
  treesPlanted: number;
  challengeComplete: boolean;
}

export const NO_SHARED_PROGRESS: SharedProgressView = { treesPlanted: 0, challengeComplete: false };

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
  /** Personal goals read the player's world; shared ones read the neighbourhood's. */
  done: (world: WorldState, shared: SharedProgressView) => boolean;
  shared?: boolean;
}

export const CITY_GOALS: readonly CityGoal[] = [
  { id: "bharathi-clean", title: "Clean up Bharathi Street", available: true, done: (w) => w.bharathiClean },
  {
    id: "park-trees",
    title: "Plant trees in the park",
    available: true,
    shared: true,
    done: (_, s) => s.treesPlanted >= TREE_SPOTS.length,
  },
  {
    id: "festival-lights",
    title: "Light up the neighbourhood together",
    available: true,
    shared: true,
    done: (_, s) => s.challengeComplete,
  },
  { id: "footpaths", title: "Clear blocked footpaths", available: true, done: (w) => w.footpathsClear },
  { id: "safe-crossings", title: "Help people cross safely", available: true, done: (w) => w.crossingsDone },
  { id: "sannathi-street", title: "Restore Sannathi Street", available: false, done: () => false },
];

export function cityProgress(world: WorldState, shared: SharedProgressView = NO_SHARED_PROGRESS) {
  const done = CITY_GOALS.filter((g) => g.done(world, shared)).length;
  return { done, total: CITY_GOALS.length };
}

/** Totals across every player, from GET /v1/city. */
export interface CommunityStats {
  players: number;
  litterSorted: number;
  missionsCompleted: number;
  streetsCleaned: number;
}
