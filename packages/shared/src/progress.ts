import { MISSIONS, type MissionStatus } from "./missions";
import { AREA_MISSION_ID } from "./areamissions";
import { ERI_PLACES, PLACES } from "./places";
import { DEFAULT_APPEARANCE, parseAppearance, type Appearance } from "./appearance";

/** Every named place in the city (Thiru Nagar's and Eri Karai's). */
export const ALL_PLACES: readonly string[] = [...PLACES, ...ERI_PLACES];

/**
 * The saved state of one player. The same shape is stored in localStorage for
 * guests and in PostgreSQL for signed-in players, and is validated with
 * parseProgress() wherever it crosses a trust boundary.
 */

export interface WorldState {
  /** Bharathi Street has been cleaned up. */
  bharathiClean: boolean;
  /** Eri Karai's market footpaths have been cleared. */
  footpathsClear: boolean;
  /** Every elderly resident has been helped across. */
  crossingsDone: boolean;
}

export interface PlayerStats {
  litterCollected: number;
  litterSorted: number;
  sortingMistakes: number;
  missionsCompleted: number;
  perfectMissions: number;
  /** Metres walked or run. */
  distanceWalked: number;
  /** Names of streets and places visited, real or story. */
  placesVisited: string[];
  /** Real map areas played in, as "<tile x>-<tile y>". */
  areasVisited: string[];
  /** Saplings this player helped plant in the shared park. */
  saplingsPlanted: number;
  /** Of those, how many were planted together with another player. */
  coopPlantings: number;
  /** Items counted toward community challenges. */
  challengeContributions: number;
  /** Metres ridden on a bicycle. */
  distanceCycled: number;
  /** Footpath obstructions cleared. */
  obstructionsCleared: number;
  /** Elderly residents helped across the road. */
  peopleHelpedAcross: number;
}

/** In-progress state of the clean-up mission, so a reload resumes it. */
export interface CleanupState {
  /** The clean-up mission this belongs to: progress on another street starts afresh. */
  mission: string;
  collected: string[];
  carried: string[];
  sorted: number;
  mistakes: number;
}

export interface ProgressSnapshot {
  schema: 1;
  xp: number;
  missions: Record<string, MissionStatus>;
  world: WorldState;
  stats: PlayerStats;
  achievements: string[];
  cleanup: CleanupState;
  appearance: Appearance;
}

export function emptyProgress(): ProgressSnapshot {
  return {
    schema: 1,
    xp: 0,
    missions: {},
    world: { bharathiClean: false, footpathsClear: false, crossingsDone: false },
    stats: {
      litterCollected: 0,
      litterSorted: 0,
      sortingMistakes: 0,
      missionsCompleted: 0,
      perfectMissions: 0,
      distanceWalked: 0,
      placesVisited: [],
      areasVisited: [],
      saplingsPlanted: 0,
      coopPlantings: 0,
      challengeContributions: 0,
      distanceCycled: 0,
      obstructionsCleared: 0,
      peopleHelpedAcross: 0,
    },
    achievements: [],
    cleanup: { mission: "", collected: [], carried: [], sorted: 0, mistakes: 0 },
    appearance: { ...DEFAULT_APPEARANCE },
  };
}

const MAX_XP = 10_000_000;
const MAX_COUNT = 1_000_000;
const MAX_DISTANCE = 100_000_000;
const ITEM_ID = /^[a-z0-9-]{1,32}$/;
const STATUSES: readonly MissionStatus[] = ["available", "active", "complete"];
const AREA_ID = /^\d{1,7}-\d{1,7}$/;
/** Missions and places saved at most: plenty for years of play, small enough to store. */
const MAX_MISSIONS = 600;
const MAX_NAMES = 400;
const MAX_NAME_LENGTH = 80;

/** A known story mission, or a generated one for a real area. */
export const isMissionId = (id: string) => MISSIONS.some((m) => m.id === id) || AREA_MISSION_ID.test(id);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function count(v: unknown, max = MAX_COUNT): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0;
}

function idList(v: unknown, allowed?: readonly string[], max = 64): string[] {
  if (!Array.isArray(v)) return [];
  const out = new Set<string>();
  for (const item of v) {
    if (typeof item !== "string") continue;
    if (allowed ? allowed.includes(item) : ITEM_ID.test(item)) out.add(item);
    if (out.size >= max) break;
  }
  return [...out];
}

/** Place names: trimmed, non-empty, printable, capped in length and number. */
function nameList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const out = new Set<string>();
  for (const item of v) {
    if (typeof item !== "string") continue;
    const name = item.trim();
    if (name && name.length <= MAX_NAME_LENGTH && !/[\u0000-\u001f\u007f]/.test(name)) out.add(name);
    if (out.size >= MAX_NAMES) break;
  }
  return [...out];
}

/**
 * Validate untrusted input into a well-formed snapshot. Unknown fields are
 * dropped, numbers clamped, ids filtered. Returns null if it is not a
 * progress object at all.
 */
export function parseProgress(input: unknown, knownAchievements: readonly string[] = []): ProgressSnapshot | null {
  if (!isObject(input) || input.schema !== 1) return null;
  const base = emptyProgress();

  const missions: Record<string, MissionStatus> = {};
  if (isObject(input.missions)) {
    for (const [id, status] of Object.entries(input.missions)) {
      if (Object.keys(missions).length >= MAX_MISSIONS) break;
      if (isMissionId(id) && typeof status === "string" && (STATUSES as readonly string[]).includes(status)) missions[id] = status as MissionStatus;
    }
  }

  const world = isObject(input.world) ? input.world : {};
  const stats = isObject(input.stats) ? input.stats : {};
  const cleanup = isObject(input.cleanup) ? input.cleanup : {};
  const collected = idList(cleanup.collected);

  return {
    ...base,
    xp: count(input.xp, MAX_XP),
    missions,
    world: {
      bharathiClean: world.bharathiClean === true,
      footpathsClear: world.footpathsClear === true,
      crossingsDone: world.crossingsDone === true,
    },
    stats: {
      litterCollected: count(stats.litterCollected),
      litterSorted: count(stats.litterSorted),
      sortingMistakes: count(stats.sortingMistakes),
      missionsCompleted: count(stats.missionsCompleted),
      perfectMissions: count(stats.perfectMissions),
      distanceWalked: count(stats.distanceWalked, MAX_DISTANCE),
      placesVisited: nameList(stats.placesVisited),
      areasVisited: idList(stats.areasVisited, undefined, MAX_NAMES).filter((id) => AREA_ID.test(id)),
      saplingsPlanted: count(stats.saplingsPlanted),
      coopPlantings: count(stats.coopPlantings),
      challengeContributions: count(stats.challengeContributions),
      distanceCycled: count(stats.distanceCycled, MAX_DISTANCE),
      obstructionsCleared: count(stats.obstructionsCleared),
      peopleHelpedAcross: count(stats.peopleHelpedAcross),
    },
    achievements: idList(input.achievements, knownAchievements),
    cleanup: {
      mission: typeof cleanup.mission === "string" && isMissionId(cleanup.mission) ? cleanup.mission : "",
      collected,
      // You can only carry what you have collected.
      carried: idList(cleanup.carried).filter((id) => collected.includes(id)).slice(0, 4),
      sorted: count(cleanup.sorted, collected.length),
      mistakes: count(cleanup.mistakes),
    },
    // Saves from before customisation (or with invalid choices) get the default look.
    appearance: parseAppearance(input.appearance) ?? { ...DEFAULT_APPEARANCE },
  };
}
