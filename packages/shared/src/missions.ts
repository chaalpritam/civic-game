export type MissionStatus = "available" | "active" | "complete";

export interface MissionDef {
  id: string;
  title: string;
  summary: string;
  /** Awarded on completion. */
  rewardXp: number;
  /** Extra XP for completing without mistakes. */
  perfectBonusXp: number;
}

export const CLEAN_BHARATHI: MissionDef = {
  id: "clean-bharathi",
  title: "Clean up Bharathi Street",
  summary: "Pick up the litter on Bharathi Street and sort it into wet and dry bins.",
  rewardXp: 100,
  perfectBonusXp: 50,
};

/**
 * A multiplayer mission: the drive is shared by everyone in the neighbourhood.
 * Each player who plants at least one sapling earns the reward when the last
 * bed is planted.
 */
export const PLANT_PARK: MissionDef = {
  id: "plant-park",
  title: "Green Thiru Nagar Park",
  summary: "Plant saplings in the park's empty beds. Planting is faster with friends.",
  rewardXp: 120,
  perfectBonusXp: 0,
};

/** Eri Karai: clear the market footpaths so people can walk on them. */
export const CLEAR_FOOTPATHS: MissionDef = {
  id: "clear-footpaths",
  title: "Clear the footpaths",
  summary: "Move the crates, debris and parked bikes blocking the footpaths around Eri Karai Market.",
  rewardXp: 100,
  perfectBonusXp: 0,
};

/** Eri Karai: walk elderly residents safely across the busy roads by the lake. */
export const SAFE_CROSSINGS: MissionDef = {
  id: "safe-crossings",
  title: "Help people cross safely",
  summary: "Walk elderly residents across the zebra crossings by the lake. Traffic stops for people on the crossing.",
  rewardXp: 120,
  perfectBonusXp: 0,
};

export const MISSIONS: readonly MissionDef[] = [CLEAN_BHARATHI, PLANT_PARK, CLEAR_FOOTPATHS, SAFE_CROSSINGS];

export function missionById(id: string): MissionDef | undefined {
  return MISSIONS.find((m) => m.id === id);
}
