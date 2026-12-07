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
  /** The neighbourhood id this improvement belongs to. */
  neighbourhood: string;
  /** False until the activity exists in the game. */
  available: boolean;
  /** Personal goals read the player's world; shared ones read the neighbourhood's. */
  done: (world: WorldState, shared: SharedProgressView) => boolean;
  shared?: boolean;
}

export const CITY_GOALS: readonly CityGoal[] = [
  { id: "bharathi-clean", title: "Clean up Bharathi Street", neighbourhood: "thiru-nagar", available: true, done: (w) => w.bharathiClean },
  {
    id: "park-trees",
    neighbourhood: "thiru-nagar",
    title: "Plant trees in the park",
    available: true,
    shared: true,
    done: (_, s) => s.treesPlanted >= TREE_SPOTS.length,
  },
  {
    id: "festival-lights",
    neighbourhood: "thiru-nagar",
    title: "Light up the neighbourhood together",
    available: true,
    shared: true,
    done: (_, s) => s.challengeComplete,
  },
  { id: "sannathi-street", title: "Restore Sannathi Street", neighbourhood: "thiru-nagar", available: false, done: () => false },
  { id: "footpaths", title: "Clear blocked footpaths", neighbourhood: "eri-karai", available: true, done: (w) => w.footpathsClear },
  { id: "safe-crossings", title: "Help people cross safely", neighbourhood: "eri-karai", available: true, done: (w) => w.crossingsDone },
];

/** Goals done out of the total, for the whole city or one neighbourhood. */
export function cityProgress(world: WorldState, shared: SharedProgressView = NO_SHARED_PROGRESS, neighbourhood?: string) {
  const goals = neighbourhood ? CITY_GOALS.filter((g) => g.neighbourhood === neighbourhood) : CITY_GOALS;
  const done = goals.filter((g) => g.done(world, shared)).length;
  return { done, total: goals.length };
}

/** Totals across every player, from GET /v1/city. */
export interface CommunityStats {
  players: number;
  litterSorted: number;
  missionsCompleted: number;
  streetsCleaned: number;
}
