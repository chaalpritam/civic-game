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

export const MISSIONS: readonly MissionDef[] = [CLEAN_BHARATHI, PLANT_PARK];

export function missionById(id: string): MissionDef | undefined {
  return MISSIONS.find((m) => m.id === id);
}
